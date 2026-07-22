"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  syncOrganizationProcessesFromDatajud,
  syncProcessMovementsFromDatajud,
} from "@/modules/integrations/services/datajud-sync";

function canSyncProcesses(role: string): boolean {
  return [
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
  ].includes(role);
}

function readApiUrl(config: unknown): string | null {
  if (
    typeof config === "object" &&
    config !== null &&
    "apiUrl" in config &&
    typeof (config as { apiUrl?: unknown }).apiUrl === "string"
  ) {
    return (config as { apiUrl: string }).apiUrl;
  }
  return null;
}

async function loadDatajudIntegration(
  organizationId: string
): Promise<
  | { ok: true; apiUrl: string | null; secretsEncrypted: string }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id, config, secrets_encrypted, status")
    .eq("organization_id", organizationId)
    .eq("provider", "datajud")
    .is("deleted_at", null)
    .maybeSingle();

  if (!integration?.secrets_encrypted) {
    return {
      ok: false,
      error:
        "Configure a integração DataJud em Integrações (URL + API Key) antes de sincronizar.",
    };
  }

  if (integration.status === "disabled") {
    return { ok: false, error: "A integração DataJud está desativada." };
  }

  return {
    ok: true,
    apiUrl: readApiUrl(integration.config),
    secretsEncrypted: integration.secrets_encrypted,
  };
}

export async function syncProcessHistoryAction(
  processId: string
): Promise<ActionResult<{ inserted: number; skipped: number }>> {
  if (!hasSupabaseConfig()) {
    return fail("Supabase ainda não está configurado.");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canSyncProcesses(profile.role)) {
    return fail("Sem permissão para consultar o histórico.");
  }

  try {
    const supabase = await createClient();
    const { data: process, error: processError } = await supabase
      .from("legal_processes")
      .select("id, process_number, normalized_process_number")
      .eq("id", processId)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null)
      .maybeSingle();

    if (processError || !process) {
      return fail("Processo não encontrado.");
    }

    const processNumber =
      process.normalized_process_number || process.process_number;
    if (!processNumber) {
      return fail("Processo sem número CNJ para consultar no DataJud.");
    }

    const integration = await loadDatajudIntegration(profile.organization_id);
    if (!integration.ok) {
      return fail(integration.error);
    }

    const writer =
      env.supabaseServiceRoleKey != null && env.supabaseServiceRoleKey !== ""
        ? createAdminClient()
        : supabase;

    const result = await syncProcessMovementsFromDatajud({
      supabase: writer,
      organizationId: profile.organization_id,
      processId: process.id,
      processNumber,
      apiUrl: integration.apiUrl,
      secretsEncrypted: integration.secretsEncrypted,
      userId: profile.id,
    });

    if (result.error) {
      return fail(result.error);
    }

    if (!result.found) {
      return fail(
        "Processo não encontrado no DataJud para este tribunal (pode estar sigiloso ou ainda não indexado)."
      );
    }

    revalidatePath(`/processos/${processId}`);
    revalidatePath("/processos");
    revalidatePath("/dashboard");

    return ok(
      { inserted: result.inserted, skipped: result.skipped },
      result.inserted > 0
        ? `${result.inserted} movimentação(ões) importada(s) do DataJud.`
        : result.skipped > 0
          ? "Histórico já estava atualizado (sem novos movimentos)."
          : "Consulta concluída, sem movimentações retornadas."
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao sincronizar histórico."));
  }
}

export async function syncAllProcessesHistoryAction(): Promise<
  ActionResult<{
    processed: number;
    inserted: number;
    skipped: number;
    missing: number;
  }>
> {
  if (!hasSupabaseConfig()) {
    return fail("Supabase ainda não está configurado.");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canSyncProcesses(profile.role)) {
    return fail("Sem permissão para consultar o histórico.");
  }

  try {
    const integration = await loadDatajudIntegration(profile.organization_id);
    if (!integration.ok) {
      return fail(integration.error);
    }

    const writer =
      env.supabaseServiceRoleKey != null && env.supabaseServiceRoleKey !== ""
        ? createAdminClient()
        : await createClient();

    const summary = await syncOrganizationProcessesFromDatajud({
      supabase: writer,
      organizationId: profile.organization_id,
      apiUrl: integration.apiUrl,
      secretsEncrypted: integration.secretsEncrypted,
      userId: profile.id,
      limit: 100,
    });

    revalidatePath("/processos");
    revalidatePath("/dashboard");

    if (summary.processed === 0) {
      return fail("Nenhum processo com número CNJ para sincronizar.");
    }

    const schemaError = summary.errors.find((item) =>
      item.includes("last_history_sync_at")
    );
    if (schemaError) {
      return fail(schemaError.replace(/^[^:]+:\s*/, ""));
    }

    if (summary.errors.length > 0 && summary.inserted === 0) {
      return fail(summary.errors[0] ?? "Falha ao sincronizar históricos.");
    }

    const message = [
      `${summary.processed} processo(s) consultado(s)`,
      `${summary.inserted} movimento(s) novo(s)`,
      summary.skipped ? `${summary.skipped} já existente(s)` : null,
      summary.missing ? `${summary.missing} sem retorno no DataJud` : null,
      summary.errors.length ? `${summary.errors.length} com aviso` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return ok(
      {
        processed: summary.processed,
        inserted: summary.inserted,
        skipped: summary.skipped,
        missing: summary.missing,
      },
      message
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao sincronizar históricos."));
  }
}
