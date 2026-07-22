export type IntegrationProvider =
  | "gmail"
  | "email_api"
  | "datajud"
  | "webhook";

export type IntegrationStatus =
  | "disabled"
  | "pending"
  | "active"
  | "error";

export type SyncRunStatus = "running" | "success" | "partial" | "failed";

export type WebhookDirection = "inbound" | "outbound";

export type Integration = {
  id: string;
  organization_id: string;
  provider: IntegrationProvider;
  display_name: string;
  status: IntegrationStatus;
  config: Record<string, unknown>;
  has_secrets: boolean;
  last_sync_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export type IntegrationSyncRun = {
  id: string;
  organization_id: string;
  integration_id: string;
  status: SyncRunStatus;
  started_at: string;
  finished_at: string | null;
  items_processed: number;
  message: string | null;
  created_at: string;
};

export type WebhookEndpoint = {
  id: string;
  organization_id: string;
  name: string;
  direction: WebhookDirection;
  target_url: string | null;
  events: string[];
  status: IntegrationStatus;
  last_delivery_at: string | null;
  created_at: string;
};

export type ProviderCatalogItem = {
  provider: IntegrationProvider;
  name: string;
  description: string;
  category: "email" | "tribunal" | "webhook";
  configFields: Array<{
    key: string;
    label: string;
    placeholder?: string;
    secret?: boolean;
  }>;
};

export const PROVIDER_CATALOG: ProviderCatalogItem[] = [
  {
    provider: "datajud",
    name: "DataJud / CNJ",
    description: "Consulta automática de movimentações processuais no CNJ/DataJud.",
    category: "tribunal",
    configFields: [
      { key: "apiUrl", label: "URL da API", placeholder: "https://api-publica.datajud.cnj.jus.br" },
      { key: "apiKey", label: "API Key", secret: true },
    ],
  },
  {
    provider: "gmail",
    name: "Gmail",
    description: "Leitura de e-mails jurídicos via OAuth Google.",
    category: "email",
    configFields: [
      { key: "mailbox", label: "Caixa de entrada", placeholder: "juridico@empresa.com" },
      { key: "label", label: "Label/filtro", placeholder: "Processos" },
    ],
  },
  {
    provider: "email_api",
    name: "Provedor de e-mail",
    description: "Envio transacional (API key + remetente).",
    category: "email",
    configFields: [
      { key: "from", label: "Remetente", placeholder: "noreply@empresa.com" },
      { key: "apiKey", label: "API Key", secret: true },
    ],
  },
  {
    provider: "webhook",
    name: "Webhooks",
    description: "Recebimento e entrega de eventos externos.",
    category: "webhook",
    configFields: [
      { key: "defaultEvents", label: "Eventos padrão", placeholder: "process.updated,deadline.due" },
    ],
  },
];

export const INTEGRATION_STATUS_LABELS: Record<IntegrationStatus, string> = {
  disabled: "Desativada",
  pending: "Pendente",
  active: "Ativa",
  error: "Erro",
};

export const SYNC_STATUS_LABELS: Record<SyncRunStatus, string> = {
  running: "Em execução",
  success: "Sucesso",
  partial: "Parcial",
  failed: "Falhou",
};
