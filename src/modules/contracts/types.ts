import type { ContractStatus, FeeModel } from "@/types/contract";
import type { ConfidentialityLevel } from "@/types/process";

export type ContractType =
  | "escritorio"
  | "advogado_individual"
  | "consultoria"
  | "assessoria_mensal"
  | "atuacao_por_processo"
  | "atuacao_por_projeto"
  | "exito"
  | "hibrido"
  | "convenio"
  | "outro";

export type AmendmentType =
  | "prazo"
  | "valor"
  | "escopo"
  | "remuneracao"
  | "responsaveis"
  | "rescisao"
  | "outro";

export type ObligationStatus =
  | "pendente"
  | "em_andamento"
  | "concluida"
  | "cancelada";

export type Contract = {
  id: string;
  organization_id: string;
  contract_number: string;
  title: string;
  contract_type: ContractType;
  office_id: string | null;
  lawyer_id: string | null;
  object: string | null;
  scope: string | null;
  legal_area: string | null;
  signed_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  notice_period_days: number | null;
  auto_renew: boolean;
  decision_deadline: string | null;
  status: ContractStatus;
  fee_model: FeeModel;
  fixed_value: number | null;
  monthly_value: number | null;
  hourly_value: number | null;
  success_fee_percentage: number | null;
  financial_limit: number | null;
  estimated_total_value: number | null;
  adjustment_index: string | null;
  billing_frequency: string | null;
  cost_center: string | null;
  contract_manager_id: string | null;
  legal_responsible_id: string | null;
  sla: string | null;
  obligations: string | null;
  payment_terms: string | null;
  relevant_clauses: string | null;
  confidentiality: ConfidentialityLevel;
  notes: string | null;
  closed_at: string | null;
  closure_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type ContractWithRelations = Contract & {
  office?: { id: string; legal_name: string; trade_name: string | null } | null;
  lawyer?: { id: string; full_name: string } | null;
};

export type ContractAmendment = {
  id: string;
  organization_id: string;
  contract_id: string;
  amendment_number: string;
  amendment_type: AmendmentType;
  description: string;
  signed_at: string | null;
  effective_at: string | null;
  new_end_date: string | null;
  value_change: number | null;
  new_success_fee_percentage: number | null;
  new_scope: string | null;
  status: string;
  created_at: string;
};

export type ContractObligation = {
  id: string;
  organization_id: string;
  contract_id: string;
  title: string;
  description: string | null;
  responsible_id: string | null;
  due_at: string | null;
  recurrence: string | null;
  status: ObligationStatus;
  completed_at: string | null;
  created_at: string;
};

export type ProcessContractLink = {
  id: string;
  process_id: string;
  contract_id: string;
  starts_at: string | null;
  ends_at: string | null;
  notes: string | null;
  process?: {
    id: string;
    title: string;
    process_number: string | null;
  } | null;
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  rascunho: "Rascunho",
  em_aprovacao: "Em aprovação",
  ativo: "Ativo",
  suspenso: "Suspenso",
  proximo_vencimento: "Próximo do vencimento",
  encerrado: "Encerrado",
  rescindido: "Rescindido",
  cancelado: "Cancelado",
};

export const FEE_MODEL_LABELS: Record<FeeModel, string> = {
  valor_fixo: "Valor fixo",
  mensalidade: "Mensalidade",
  por_hora: "Por hora",
  por_processo: "Por processo",
  por_atividade: "Por atividade",
  percentual_exito: "Percentual de êxito",
  hibrido: "Híbrido",
};

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  escritorio: "Contrato com escritório",
  advogado_individual: "Advogado individual",
  consultoria: "Consultoria jurídica",
  assessoria_mensal: "Assessoria mensal",
  atuacao_por_processo: "Atuação por processo",
  atuacao_por_projeto: "Atuação por projeto",
  exito: "Contrato de êxito",
  hibrido: "Contrato híbrido",
  convenio: "Convênio",
  outro: "Outro",
};

export const AMENDMENT_TYPE_LABELS: Record<AmendmentType, string> = {
  prazo: "Prazo",
  valor: "Valor",
  escopo: "Escopo",
  remuneracao: "Remuneração",
  responsaveis: "Responsáveis",
  rescisao: "Rescisão",
  outro: "Outro",
};

export const OBLIGATION_STATUS_LABELS: Record<ObligationStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};
