import type { ProcessPriority } from "@/types/process";

export type EventType =
  | "prazo_processual"
  | "prazo_interno"
  | "audiencia"
  | "reuniao"
  | "pericia"
  | "sessao"
  | "sustentacao"
  | "entrega_documento"
  | "pagamento"
  | "vencimento_contrato"
  | "renovacao_contrato"
  | "outro";

export type EventStatus =
  | "pendente"
  | "em_andamento"
  | "concluido"
  | "cancelado"
  | "vencido";

export type LegalEvent = {
  id: string;
  organization_id: string;
  process_id: string | null;
  contract_id: string | null;
  title: string;
  description: string | null;
  event_type: EventType;
  start_at: string;
  end_at: string | null;
  all_day: boolean;
  priority: ProcessPriority;
  status: EventStatus;
  internal_responsible_id: string | null;
  office_id: string | null;
  lawyer_id: string | null;
  location: string | null;
  meeting_url: string | null;
  reminder_settings: number[];
  completed_at: string | null;
  completion_notes: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LegalEventWithRelations = LegalEvent & {
  process?: { id: string; title: string; process_number: string | null } | null;
  office?: { id: string; legal_name: string; trade_name: string | null } | null;
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  prazo_processual: "Prazo processual",
  prazo_interno: "Prazo interno",
  audiencia: "Audiência",
  reuniao: "Reunião",
  pericia: "Perícia",
  sessao: "Sessão",
  sustentacao: "Sustentação",
  entrega_documento: "Entrega de documento",
  pagamento: "Pagamento",
  vencimento_contrato: "Vencimento de contrato",
  renovacao_contrato: "Renovação de contrato",
  outro: "Outro",
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
  vencido: "Vencido",
};

export const REMINDER_OPTIONS = [
  { value: 0, label: "No dia" },
  { value: 1, label: "1 dia antes" },
  { value: 3, label: "3 dias antes" },
  { value: 7, label: "7 dias antes" },
  { value: 15, label: "15 dias antes" },
  { value: 30, label: "30 dias antes" },
] as const;
