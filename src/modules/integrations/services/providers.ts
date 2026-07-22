import "server-only";
import type { Integration, IntegrationProvider } from "@/modules/integrations/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { syncOrganizationProcessesFromDatajud } from "@/modules/integrations/services/datajud-sync";

export type SyncResult = {
  status: "success" | "partial" | "failed";
  itemsProcessed: number;
  message: string;
  metadata?: Record<string, unknown>;
};

export type ProviderSyncOptions = {
  secretsEncrypted?: string | null;
};

export async function runProviderSync(
  integration: Integration,
  options: ProviderSyncOptions = {}
): Promise<SyncResult> {
  switch (integration.provider) {
    case "gmail":
      return syncGmail(integration);
    case "email_api":
      return syncEmailApi(integration);
    case "datajud":
      return syncDatajud(integration, options);
    case "webhook":
      return syncWebhook(integration);
    default:
      return {
        status: "failed",
        itemsProcessed: 0,
        message: "Provedor não suportado.",
      };
  }
}

async function syncGmail(integration: Integration): Promise<SyncResult> {
  if (integration.status !== "active" && integration.status !== "pending") {
    return {
      status: "failed",
      itemsProcessed: 0,
      message: "Integração Gmail não está ativa.",
    };
  }

  const mailbox =
    typeof integration.config.mailbox === "string"
      ? integration.config.mailbox
      : "não configurada";

  return {
    status: "success",
    itemsProcessed: 0,
    message: `Adapter Gmail pronto. Caixa: ${mailbox}. Conecte OAuth para sincronizar.`,
    metadata: { provider: "gmail", mode: "stub" },
  };
}

async function syncEmailApi(integration: Integration): Promise<SyncResult> {
  if (!integration.has_secrets) {
    return {
      status: "failed",
      itemsProcessed: 0,
      message: "Informe a API Key do provedor de e-mail.",
    };
  }

  return {
    status: "success",
    itemsProcessed: 0,
    message: "Provedor de e-mail validado (modo preparação). Envio real na operação.",
    metadata: { provider: "email_api", mode: "stub" },
  };
}

async function syncDatajud(
  integration: Integration,
  options: ProviderSyncOptions
): Promise<SyncResult> {
  const apiUrl =
    typeof integration.config.apiUrl === "string"
      ? integration.config.apiUrl
      : null;

  if (!options.secretsEncrypted && !integration.has_secrets) {
    return {
      status: "failed",
      itemsProcessed: 0,
      message: "Configure a API Key do DataJud em Integrações.",
    };
  }

  try {
    const supabase =
      env.supabaseServiceRoleKey != null && env.supabaseServiceRoleKey !== ""
        ? createAdminClient()
        : await createClient();

    const summary = await syncOrganizationProcessesFromDatajud({
      supabase,
      organizationId: integration.organization_id,
      apiUrl,
      secretsEncrypted: options.secretsEncrypted,
      limit: 40,
    });

    const hasErrors = summary.errors.length > 0;
    const status =
      summary.processed === 0
        ? "partial"
        : hasErrors && summary.inserted === 0
          ? "failed"
          : hasErrors
            ? "partial"
            : "success";

    return {
      status,
      itemsProcessed: summary.inserted,
      message: [
        `${summary.processed} processo(s) consultado(s)`,
        `${summary.inserted} movimento(s) novo(s)`,
        summary.skipped ? `${summary.skipped} já existente(s)` : null,
        summary.missing ? `${summary.missing} sem retorno no DataJud` : null,
        hasErrors ? `${summary.errors.length} erro(s)` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      metadata: {
        provider: "datajud",
        mode: "live",
        apiUrl,
        ...summary,
      },
    };
  } catch (error) {
    return {
      status: "failed",
      itemsProcessed: 0,
      message:
        error instanceof Error
          ? error.message
          : "Falha ao sincronizar DataJud.",
    };
  }
}

async function syncWebhook(integration: Integration): Promise<SyncResult> {
  return {
    status: "success",
    itemsProcessed: 0,
    message: "Endpoints de webhook ativos para recebimento/entrega.",
    metadata: {
      provider: "webhook" satisfies IntegrationProvider,
      mode: "stub",
      config: integration.config,
    },
  };
}
