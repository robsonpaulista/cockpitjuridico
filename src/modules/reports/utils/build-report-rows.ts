import type { ExecutiveReport, ReportSection } from "@/modules/reports/types";
import { REPORT_SECTION_LABELS } from "@/modules/reports/types";

export type ReportRow = {
  section: string;
  group: string;
  label: string;
  quantity: string;
  value: string;
};

export function buildReportRows(
  report: ExecutiveReport,
  section: ReportSection
): ReportRow[] {
  const rows: ReportRow[] = [];

  function pushIndicator(
    sectionLabel: string,
    group: string,
    label: string,
    quantity = "",
    value = ""
  ) {
    rows.push({
      section: sectionLabel,
      group,
      label,
      quantity,
      value,
    });
  }

  function pushBuckets(
    sectionLabel: string,
    group: string,
    buckets: { label: string; count: number; amount?: number }[]
  ) {
    for (const bucket of buckets) {
      rows.push({
        section: sectionLabel,
        group,
        label: bucket.label,
        quantity: String(bucket.count),
        value: bucket.amount !== undefined ? String(bucket.amount) : "",
      });
    }
  }

  if (section === "resumo" || section === "juridico") {
    const label = REPORT_SECTION_LABELS.juridico;
    pushIndicator(label, "indicadores", "Processos ativos", String(report.legal.active));
    pushIndicator(label, "indicadores", "Processos totais", String(report.legal.total));
    pushIndicator(label, "indicadores", "Risco alto/crítico", String(report.legal.highRisk));
    pushBuckets(label, "Por status", report.legal.byStatus);
    pushBuckets(label, "Por risco", report.legal.byRisk);
    pushBuckets(label, "Por área", report.legal.byArea);
  }

  if (section === "resumo" || section === "prazos") {
    const label = REPORT_SECTION_LABELS.prazos;
    pushIndicator(label, "indicadores", "Vencidos", String(report.deadlines.overdue));
    pushIndicator(
      label,
      "indicadores",
      "Próximos 7 dias",
      String(report.deadlines.upcoming7)
    );
    pushIndicator(label, "indicadores", "Críticos", String(report.deadlines.critical));
    pushBuckets(label, "Por tipo", report.deadlines.byType);
    pushBuckets(label, "Por status", report.deadlines.byStatus);
  }

  if (section === "resumo" || section === "contratos") {
    const label = REPORT_SECTION_LABELS.contratos;
    pushIndicator(label, "indicadores", "Total", String(report.contracts.total));
    pushIndicator(label, "indicadores", "Ativos", String(report.contracts.active));
    pushIndicator(
      label,
      "indicadores",
      "A vencer (30 dias)",
      String(report.contracts.expiringSoon)
    );
    pushIndicator(
      label,
      "indicadores",
      "Mensalidade acumulada",
      "",
      String(report.contracts.monthlyValueTotal)
    );
    pushBuckets(label, "Por status", report.contracts.byStatus);
    pushBuckets(label, "Por tipo", report.contracts.byType);
  }

  if ((section === "resumo" || section === "financeiro") && report.financial) {
    const label = REPORT_SECTION_LABELS.financeiro;
    pushIndicator(
      label,
      "indicadores",
      "Despesa do mês",
      "",
      String(report.financial.monthExpense)
    );
    pushIndicator(
      label,
      "indicadores",
      "Vencidos",
      String(report.financial.overdueCount),
      String(report.financial.overdueAmount)
    );
    pushIndicator(
      label,
      "indicadores",
      "Pendências",
      "",
      String(report.financial.pendingAmount)
    );
    pushIndicator(
      label,
      "indicadores",
      "Provisões",
      "",
      String(report.financial.provisionTotal)
    );
    pushBuckets(label, "Por tipo", report.financial.byType);
    pushBuckets(label, "Por status", report.financial.byStatus);
  }

  if (section === "resumo" || section === "documentos") {
    const label = REPORT_SECTION_LABELS.documentos;
    pushIndicator(label, "indicadores", "Total de arquivos", String(report.documents.total));
    pushIndicator(
      label,
      "indicadores",
      "Volume (bytes)",
      "",
      String(report.documents.totalSizeBytes)
    );
    pushBuckets(label, "Por categoria", report.documents.byCategory);
    pushBuckets(label, "Por visibilidade", report.documents.byVisibility);
  }

  if (section === "resumo" || section === "escritorios") {
    const label = REPORT_SECTION_LABELS.escritorios;
    pushIndicator(
      label,
      "indicadores",
      "Escritórios",
      String(report.offices.totalOffices)
    );
    pushIndicator(
      label,
      "indicadores",
      "Advogados",
      String(report.offices.totalLawyers)
    );
    pushBuckets(label, "Processos por escritório", report.offices.processesByOffice);
    pushBuckets(label, "Contratos por escritório", report.offices.contractsByOffice);
  }

  return rows;
}

export function reportRowsToMatrix(rows: ReportRow[]): string[][] {
  return [
    ["Seção", "Grupo", "Rótulo", "Quantidade", "Valor"],
    ...rows.map((row) => [
      row.section,
      row.group,
      row.label,
      row.quantity,
      row.value,
    ]),
  ];
}
