export type ReportBucket = {
  key: string;
  label: string;
  count: number;
  amount?: number;
};

export type LegalReport = {
  total: number;
  active: number;
  highRisk: number;
  byStatus: ReportBucket[];
  byRisk: ReportBucket[];
  byArea: ReportBucket[];
};

export type DeadlineReport = {
  overdue: number;
  upcoming7: number;
  critical: number;
  byType: ReportBucket[];
  byStatus: ReportBucket[];
};

export type ContractReport = {
  total: number;
  active: number;
  expiringSoon: number;
  byStatus: ReportBucket[];
  byType: ReportBucket[];
  monthlyValueTotal: number;
};

export type FinancialReport = {
  monthExpense: number;
  overdueAmount: number;
  overdueCount: number;
  pendingAmount: number;
  paidMonth: number;
  provisionTotal: number;
  recoveredTotal: number;
  byType: ReportBucket[];
  byStatus: ReportBucket[];
};

export type DocumentsReport = {
  total: number;
  byCategory: ReportBucket[];
  byVisibility: ReportBucket[];
  totalSizeBytes: number;
};

export type OfficesReport = {
  totalOffices: number;
  totalLawyers: number;
  processesByOffice: ReportBucket[];
  contractsByOffice: ReportBucket[];
};

export type ExecutiveReport = {
  generatedAt: string;
  legal: LegalReport;
  deadlines: DeadlineReport;
  contracts: ContractReport;
  financial: FinancialReport | null;
  documents: DocumentsReport;
  offices: OfficesReport;
};

export type ReportSection =
  | "resumo"
  | "juridico"
  | "prazos"
  | "contratos"
  | "financeiro"
  | "documentos"
  | "escritorios";

export const REPORT_SECTION_LABELS: Record<ReportSection, string> = {
  resumo: "Resumo executivo",
  juridico: "Jurídico",
  prazos: "Prazos",
  contratos: "Contratos",
  financeiro: "Financeiro",
  documentos: "Documentos",
  escritorios: "Escritórios",
};
