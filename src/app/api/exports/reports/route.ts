import { NextResponse } from "next/server";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { canAccessReports } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { getExecutiveReport } from "@/modules/reports/queries/reports";
import { getDetailReport } from "@/modules/reports/queries/detail-report";
import { toCsv } from "@/modules/reports/utils/aggregate";
import {
  buildReportRows,
  reportRowsToMatrix,
} from "@/modules/reports/utils/build-report-rows";
import { detailReportToMatrix } from "@/modules/reports/utils/build-detail-report";
import { toSpreadsheetMl } from "@/modules/reports/utils/to-spreadsheet-ml";
import { toReportPdf } from "@/modules/reports/utils/to-simple-pdf";
import {
  REPORT_SECTION_LABELS,
  type ReportSection,
} from "@/modules/reports/types";
import { CONTRACT_STATUS_LABELS, CONTRACT_TYPE_LABELS } from "@/modules/contracts/types";
import {
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
} from "@/modules/processes/types";
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from "@/modules/events/types";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
} from "@/modules/financial/types";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
} from "@/modules/documents/types";

const SECTIONS: ReportSection[] = [
  "resumo",
  "juridico",
  "prazos",
  "contratos",
  "financeiro",
  "documentos",
  "escritorios",
];

export async function GET(request: Request) {
  if (!hasSupabaseConfig()) {
    return NextResponse.json(
      { error: "Supabase não configurado." },
      { status: 503 }
    );
  }

  const profile = await getCurrentProfile();
  if (!profile || !canAccessReports(profile.role)) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const sectionParam = searchParams.get("section") || "resumo";
  const section = (
    SECTIONS.includes(sectionParam as ReportSection) ? sectionParam : "resumo"
  ) as ReportSection;
  const formatParam = (searchParams.get("format") || "csv").toLowerCase();
  const detailMode =
    section !== "resumo" && searchParams.get("detail") !== "0";

  const filters = {
    status: searchParams.get("status") || undefined,
    risk: searchParams.get("risk") || undefined,
    area: searchParams.get("area") || undefined,
    type: searchParams.get("type") || undefined,
  };

  const report = await getExecutiveReport();
  if (section === "financeiro" && !report.financial) {
    return NextResponse.json(
      { error: "Sem acesso ao relatório financeiro." },
      { status: 403 }
    );
  }

  let matrix: string[][];
  if (detailMode) {
    const detail = await getDetailReport(section, filters);
    matrix = detail ? detailReportToMatrix(detail) : [["Sem dados"]];
  } else {
    const rows = buildReportRows(report, section);
    matrix = reportRowsToMatrix(rows);
  }

  const stamp = format(new Date(report.generatedAt), "yyyyMMdd-HHmm", {
    locale: ptBR,
  });
  const baseName = `relatorio-${section}-${stamp}`;
  const sectionLabel = REPORT_SECTION_LABELS[section];
  const generatedAtLabel = format(
    new Date(report.generatedAt),
    "dd/MM/yyyy HH:mm",
    { locale: ptBR }
  );

  if (formatParam === "xlsx" || formatParam === "xls") {
    const xml = toSpreadsheetMl(matrix, sectionLabel);
    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseName}.xls"`,
      },
    });
  }

  if (formatParam === "pdf") {
    const pdf = toReportPdf({
      title: `${sectionLabel} — Legal Cockpit`,
      subtitle: `Gerado em ${generatedAtLabel}`,
      sectionLabel,
      matrix,
      filtersSummary: detailMode
        ? buildFiltersSummary(section, filters)
        : undefined,
    });
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${baseName}.pdf"`,
      },
    });
  }

  const csv = `\uFEFF${toCsv(matrix)}`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${baseName}.csv"`,
    },
  });
}

function buildFiltersSummary(
  section: ReportSection,
  filters: {
    status?: string;
    risk?: string;
    area?: string;
    type?: string;
  }
): string | undefined {
  const parts: string[] = [];

  if (filters.status) {
    parts.push(`Status: ${labelForStatus(section, filters.status)}`);
  }
  if (filters.risk) {
    parts.push(
      `Risco: ${RISK_LEVEL_LABELS[filters.risk as keyof typeof RISK_LEVEL_LABELS] ?? filters.risk}`
    );
  }
  if (filters.type) {
    parts.push(`Tipo: ${labelForType(section, filters.type)}`);
  }
  if (filters.area) {
    parts.push(`Área: ${filters.area}`);
  }

  return parts.length ? parts.join(" · ") : "Todos os registros";
}

function labelForStatus(section: ReportSection, value: string): string {
  if (section === "juridico") {
    return PROCESS_STATUS_LABELS[value as keyof typeof PROCESS_STATUS_LABELS] ?? value;
  }
  if (section === "contratos") {
    return CONTRACT_STATUS_LABELS[value as keyof typeof CONTRACT_STATUS_LABELS] ?? value;
  }
  if (section === "prazos") {
    return EVENT_STATUS_LABELS[value as keyof typeof EVENT_STATUS_LABELS] ?? value;
  }
  if (section === "financeiro") {
    return ENTRY_STATUS_LABELS[value as keyof typeof ENTRY_STATUS_LABELS] ?? value;
  }
  if (section === "documentos") {
    return (
      DOCUMENT_VISIBILITY_LABELS[value as keyof typeof DOCUMENT_VISIBILITY_LABELS] ??
      value
    );
  }
  if (section === "escritorios") {
    return value === "active" ? "Ativo" : value === "inactive" ? "Inativo" : value;
  }
  return value;
}

function labelForType(section: ReportSection, value: string): string {
  if (section === "contratos") {
    return CONTRACT_TYPE_LABELS[value as keyof typeof CONTRACT_TYPE_LABELS] ?? value;
  }
  if (section === "prazos") {
    return EVENT_TYPE_LABELS[value as keyof typeof EVENT_TYPE_LABELS] ?? value;
  }
  if (section === "financeiro") {
    return ENTRY_TYPE_LABELS[value as keyof typeof ENTRY_TYPE_LABELS] ?? value;
  }
  if (section === "documentos") {
    return (
      DOCUMENT_CATEGORY_LABELS[value as keyof typeof DOCUMENT_CATEGORY_LABELS] ?? value
    );
  }
  return value;
}
