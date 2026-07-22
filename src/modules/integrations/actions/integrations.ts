"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  encryptSecret,
  generateWebhookSecret,
  hasEncryptionKey,
  hashSecret,
} from "@/lib/crypto/secrets";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { canManageIntegrations, isLegalAdmin } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  createWebhookSchema,
  upsertIntegrationSchema,
} from "@/modules/integrations/schemas/integration";
import { runProviderSync } from "@/modules/integrations/services/providers";
import { PROVIDER_CATALOG } from "@/modules/integrations/types";
import { mapIntegration } from "@/modules/integrations/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

export async function upsertIntegrationAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = upsertIntegrationSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageIntegrations(profile.role)) {
    return fail("Apenas superadmin gerencia integrações.");
  }

  const catalog = PROVIDER_CATALOG.find(
    (item) => item.provider === parsed.data.provider
  );
  if (!catalog) {
    return fail("Provedor inválido.");
  }

  const secretEntries = Object.entries(parsed.data.secrets ?? {}).filter(
    ([, value]) => value.trim()
  );

  let secretsEncrypted: string | null = null;
  if (secretEntries.length > 0) {
    if (!hasEncryptionKey()) {
      return fail("Configure ENCRYPTION_KEY para armazenar segredos.");
    }
    secretsEncrypted = encryptSecret(JSON.stringify(Object.fromEntries(secretEntries)));
  }

  try {
    const supabase = await createClient();
    const payload = {
      organization_id: profile.organization_id,
      provider: parsed.data.provider,
      display_name: parsed.data.displayName || catalog.name,
      status: parsed.data.status,
      config: parsed.data.config,
      updated_by: profile.id,
      created_by: profile.id,
      ...(secretsEncrypted ? { secrets_encrypted: secretsEncrypted } : {}),
      last_error: null,
    };

    const { data, error } = await supabase
      .from("integrations")
      .upsert(payload, { onConflict: "organization_id,provider" })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível salvar a integração.");
    }

    revalidatePath("/integracoes");
    return ok({ id: data.id }, "Integração salva.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao salvar integração."));
  }
}

export async function setIntegrationStatusAction(input: {
  id: string;
  status: "disabled" | "active" | "pending";
}): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile || !canManageIntegrations(profile.role)) {
    return fail("Sem permissão.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("integrations")
      .update({
        status: input.status,
        updated_by: profile.id,
        last_error: input.status === "active" ? null : undefined,
      })
      .eq("id", input.id)
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível atualizar o status.");
    }

    revalidatePath("/integracoes");
    return ok({ id: data.id }, "Status atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar status."));
  }
}

export async function runIntegrationSyncAction(
  integrationId: string
): Promise<ActionResult<{ runId: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile || !canManageIntegrations(profile.role)) {
    return fail("Sem permissão para sincronizar.");
  }

  try {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("id", integrationId)
      .is("deleted_at", null)
      .maybeSingle();

    if (error || !row) {
      return fail("Integração não encontrada.");
    }

    const integration = mapIntegration(row);

    const { data: run, error: runError } = await supabase
      .from("integration_sync_runs")
      .insert({
        organization_id: profile.organization_id,
        integration_id: integration.id,
        status: "running",
        triggered_by: profile.id,
      })
      .select("id")
      .single();

    if (runError || !run) {
      return fail("Não foi possível iniciar o sync.");
    }

    const result = await runProviderSync(integration, {
      secretsEncrypted: row.secrets_encrypted,
    });

    await supabase
      .from("integration_sync_runs")
      .update({
        status: result.status,
        finished_at: new Date().toISOString(),
        items_processed: result.itemsProcessed,
        message: result.message,
        metadata: result.metadata ?? {},
      })
      .eq("id", run.id);

    await supabase
      .from("integrations")
      .update({
        last_sync_at: new Date().toISOString(),
        last_error: result.status === "failed" ? result.message : null,
        status:
          result.status === "failed"
            ? "error"
            : integration.status === "disabled"
              ? "disabled"
              : "active",
        updated_by: profile.id,
      })
      .eq("id", integration.id);

    revalidatePath("/integracoes");
    return ok({ runId: run.id }, result.message);
  } catch (error) {
    return fail(getErrorMessage(error, "Falha na sincronização."));
  }
}

export async function createWebhookEndpointAction(
  input: unknown
): Promise<ActionResult<{ id: string; secret?: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = createWebhookSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageIntegrations(profile.role)) {
    return fail("Sem permissão.");
  }

  const events = (parsed.data.events ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const plainSecret = generateWebhookSecret();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("webhook_endpoints")
      .insert({
        organization_id: profile.organization_id,
        name: parsed.data.name,
        direction: parsed.data.direction,
        target_url: parsed.data.targetUrl || null,
        secret_hash: hashSecret(plainSecret),
        events,
        status: "active",
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível criar o webhook.");
    }

    revalidatePath("/integracoes");
    return ok(
      { id: data.id, secret: plainSecret },
      "Webhook criado. Copie o secret agora; ele não será exibido novamente."
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao criar webhook."));
  }
}

export async function deleteWebhookEndpointAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile || !canManageIntegrations(profile.role)) {
    return fail("Sem permissão.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("webhook_endpoints")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
        status: "disabled",
      })
      .eq("id", id);

    if (error) {
      return fail("Não foi possível remover o webhook.");
    }

    revalidatePath("/integracoes");
    return ok({ id }, "Webhook removido.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao remover webhook."));
  }
}

export async function canViewIntegrationsPage(): Promise<boolean> {
  const profile = await getCurrentProfile();
  if (!profile) return false;
  return canManageIntegrations(profile.role) || isLegalAdmin(profile.role);
}
