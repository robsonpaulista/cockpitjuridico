export type FinancialEntryType =
  | "parcela_contratual"
  | "mensalidade"
  | "honorario_fixo"
  | "honorario_exito"
  | "custas"
  | "despesa_processual"
  | "reembolso"
  | "provisao"
  | "contingencia"
  | "recuperacao"
  | "outro";

export type FinancialEntryStatus =
  | "previsto"
  | "aguardando_documento"
  | "aguardando_aprovacao"
  | "aprovado"
  | "pago"
  | "vencido"
  | "cancelado";

export type FinancialEntry = {
  id: string;
  organization_id: string;
  contract_id: string | null;
  process_id: string | null;
  office_id: string | null;
  lawyer_id: string | null;
  entry_type: FinancialEntryType;
  competence: string | null;
  due_at: string;
  amount: number;
  status: FinancialEntryStatus;
  invoice_number: string | null;
  paid_at: string | null;
  payment_method: string | null;
  cost_center: string | null;
  notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FinancialEntryWithRelations = FinancialEntry & {
  contract?: { id: string; title: string; contract_number: string } | null;
  process?: { id: string; title: string; process_number: string | null } | null;
  office?: { id: string; legal_name: string; trade_name: string | null } | null;
};

export type FinancialSummary = {
  monthExpense: number;
  overdueAmount: number;
  overdueCount: number;
  pendingAmount: number;
  paidMonth: number;
  provisionTotal: number;
  recoveredTotal: number;
};

export const ENTRY_TYPE_LABELS: Record<FinancialEntryType, string> = {
  parcela_contratual: "Parcela contratual",
  mensalidade: "Mensalidade",
  honorario_fixo: "Honorário fixo",
  honorario_exito: "Honorário de êxito",
  custas: "Custas judiciais",
  despesa_processual: "Despesa processual",
  reembolso: "Reembolso",
  provisao: "Provisão",
  contingencia: "Contingência",
  recuperacao: "Valor recuperado",
  outro: "Outro",
};

export const ENTRY_STATUS_LABELS: Record<FinancialEntryStatus, string> = {
  previsto: "Previsto",
  aguardando_documento: "Aguardando documento",
  aguardando_aprovacao: "Aguardando aprovação",
  aprovado: "Aprovado",
  pago: "Pago",
  vencido: "Vencido",
  cancelado: "Cancelado",
};
