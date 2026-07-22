import type { Database } from "@/types/database.types";
import type {
  AppNotification,
  NotificationPreferences,
} from "@/modules/notifications/types";

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
type PreferencesRow =
  Database["public"]["Tables"]["notification_preferences"]["Row"];

export function mapNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    organization_id: row.organization_id,
    user_id: row.user_id,
    notification_type: row.notification_type as AppNotification["notification_type"],
    title: row.title,
    body: row.body,
    href: row.href,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    dedupe_key: row.dedupe_key,
    read_at: row.read_at,
    created_at: row.created_at,
  };
}

export function mapPreferences(row: PreferencesRow): NotificationPreferences {
  return {
    user_id: row.user_id,
    organization_id: row.organization_id,
    in_app_enabled: row.in_app_enabled,
    email_enabled: row.email_enabled,
    prazo_vencido: row.prazo_vencido,
    prazo_proximo: row.prazo_proximo,
    contrato_vencendo: row.contrato_vencendo,
    pagamento_vencido: row.pagamento_vencido,
    documento_novo: row.documento_novo,
    sistema: row.sistema,
    updated_at: row.updated_at,
  };
}
