import type {
  ConfidentialityLevel,
  LossProbability,
  ProcessPriority,
  ProcessStatus,
  RiskLevel,
} from "@/types/process";

export type LegalProcess = {
  id: string;
  organization_id: string;
  process_number: string | null;
  normalized_process_number: string | null;
  internal_code: string | null;
  title: string;
  description: string | null;
  process_type: string | null;
  legal_area: string | null;
  process_class: string | null;
  subject: string | null;
  court: string | null;
  court_level: string | null;
  jurisdiction: string | null;
  court_division: string | null;
  state: string | null;
  distribution_date: string | null;
  received_at: string | null;
  status: ProcessStatus;
  current_stage: string | null;
  priority: ProcessPriority;
  confidentiality: ConfidentialityLevel;
  risk_level: RiskLevel;
  loss_probability: LossProbability | null;
  outcome: string | null;
  claim_value: number | null;
  estimated_loss: number | null;
  provision_value: number | null;
  recovered_value: number | null;
  last_movement_at: string | null;
  last_history_sync_at: string | null;
  next_deadline_at: string | null;
  internal_responsible_id: string | null;
  office_id: string | null;
  lawyer_id: string | null;
  cost_center: string | null;
  requesting_department: string | null;
  notes: string | null;
  closed_at: string | null;
  closure_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type PartyType =
  | "autor"
  | "reu"
  | "interessado"
  | "terceiro"
  | "representante"
  | "testemunha"
  | "orgao_publico";

export type PersonType = "fisica" | "juridica";

export type ProcessParty = {
  id: string;
  organization_id: string;
  process_id: string;
  party_type: PartyType;
  person_type: PersonType;
  name: string;
  cpf_cnpj: string | null;
  email: string | null;
  phone: string | null;
  representative_name: string | null;
  notes: string | null;
  created_at: string;
};

export type MovementSource =
  | "manual"
  | "email"
  | "integracao"
  | "importacao"
  | "sistema";

export type ProcessMovement = {
  id: string;
  organization_id: string;
  process_id: string;
  movement_date: string;
  title: string;
  description: string | null;
  movement_type: string | null;
  source: MovementSource;
  external_id: string | null;
  is_relevant: boolean;
  creates_deadline: boolean;
  visibility: string;
  created_by: string | null;
  created_at: string;
};

export const PROCESS_STATUS_LABELS: Record<ProcessStatus, string> = {
  novo: "Novo",
  em_analise: "Em análise",
  ativo: "Ativo",
  aguardando_documentos: "Aguardando documentos",
  aguardando_decisao: "Aguardando decisão",
  em_recurso: "Em recurso",
  suspenso: "Suspenso",
  acordo: "Acordo",
  encerrado_favoravel: "Encerrado favorável",
  encerrado_desfavoravel: "Encerrado desfavorável",
  arquivado: "Arquivado",
};

/** Statuses still in the portfolio (shown as "ativos" on the dashboard). */
export const OPEN_PROCESS_STATUSES: ProcessStatus[] = [
  "novo",
  "em_analise",
  "ativo",
  "aguardando_documentos",
  "aguardando_decisao",
  "em_recurso",
  "suspenso",
  "acordo",
];

export function isOpenProcessStatus(status: string): boolean {
  return OPEN_PROCESS_STATUSES.includes(status as ProcessStatus);
}

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
  critico: "Crítico",
};

export const PRIORITY_LABELS: Record<ProcessPriority, string> = {
  baixa: "Baixa",
  normal: "Normal",
  alta: "Alta",
  critica: "Crítica",
};

export const PARTY_TYPE_LABELS: Record<PartyType, string> = {
  autor: "Parte autora",
  reu: "Parte ré",
  interessado: "Interessado",
  terceiro: "Terceiro",
  representante: "Representante",
  testemunha: "Testemunha",
  orgao_publico: "Órgão público",
};
