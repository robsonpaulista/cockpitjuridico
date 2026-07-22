import type { Database } from "@/types/database.types";
import type {
  Integration,
  IntegrationSyncRun,
  WebhookEndpoint,
} from "@/modules/integrations/types";

type IntegrationRow = Database["public"]["Tables"]["integrations"]["Row"];
type SyncRunRow = Database["public"]["Tables"]["integration_sync_runs"]["Row"];
type WebhookRow = Database["public"]["Tables"]["webhook_endpoints"]["Row"];

export function mapIntegration(row: IntegrationRow): Integration {
  return {
    id: row.id,
    organization_id: row.organization_id,
    provider: row.provider as Integration["provider"],
    display_name: row.display_name,
    status: row.status as Integration["status"],
    config: (row.config as Record<string, unknown>) ?? {},
    has_secrets: Boolean(row.secrets_encrypted),
    last_sync_at: row.last_sync_at,
    last_error: row.last_error,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapSyncRun(row: SyncRunRow): IntegrationSyncRun {
  return {
    id: row.id,
    organization_id: row.organization_id,
    integration_id: row.integration_id,
    status: row.status as IntegrationSyncRun["status"],
    started_at: row.started_at,
    finished_at: row.finished_at,
    items_processed: row.items_processed,
    message: row.message,
    created_at: row.created_at,
  };
}

export function mapWebhook(row: WebhookRow): WebhookEndpoint {
  return {
    id: row.id,
    organization_id: row.organization_id,
    name: row.name,
    direction: row.direction as WebhookEndpoint["direction"],
    target_url: row.target_url,
    events: row.events ?? [],
    status: row.status as WebhookEndpoint["status"],
    last_delivery_at: row.last_delivery_at,
    created_at: row.created_at,
  };
}
