export type NotificationType =
  | "prazo_vencido"
  | "prazo_proximo"
  | "contrato_vencendo"
  | "pagamento_vencido"
  | "documento_novo"
  | "sistema";

export type AppNotification = {
  id: string;
  organization_id: string;
  user_id: string;
  notification_type: NotificationType;
  title: string;
  body: string | null;
  href: string | null;
  entity_type: string | null;
  entity_id: string | null;
  dedupe_key: string;
  read_at: string | null;
  created_at: string;
};

export type NotificationPreferences = {
  user_id: string;
  organization_id: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  prazo_vencido: boolean;
  prazo_proximo: boolean;
  contrato_vencendo: boolean;
  pagamento_vencido: boolean;
  documento_novo: boolean;
  sistema: boolean;
  updated_at: string;
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  prazo_vencido: "Prazo vencido",
  prazo_proximo: "Prazo próximo",
  contrato_vencendo: "Contrato a vencer",
  pagamento_vencido: "Pagamento vencido",
  documento_novo: "Novo documento",
  sistema: "Sistema",
};

export const DEFAULT_NOTIFICATION_PREFERENCES: Omit<
  NotificationPreferences,
  "user_id" | "organization_id" | "updated_at"
> = {
  in_app_enabled: true,
  email_enabled: false,
  prazo_vencido: true,
  prazo_proximo: true,
  contrato_vencendo: true,
  pagamento_vencido: true,
  documento_novo: true,
  sistema: true,
};
