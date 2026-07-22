import "server-only";
import { listContracts } from "@/modules/contracts/queries/contracts";
import { listDocuments } from "@/modules/documents/queries/documents";
import { listEvents } from "@/modules/events/queries/events";
import { listFinancialEntries } from "@/modules/financial/queries/financial";
import { listOffices } from "@/modules/offices/queries/offices";
import { listProcesses } from "@/modules/processes/queries/processes";
import {
  buildContractDetailReport,
  buildDocumentDetailReport,
  buildEventDetailReport,
  buildFinancialDetailReport,
  buildOfficeDetailReport,
  buildProcessDetailReport,
  type DetailReport,
} from "@/modules/reports/utils/build-detail-report";
import type { ReportSection } from "@/modules/reports/types";

export type ReportDetailFilters = {
  status?: string;
  risk?: string;
  area?: string;
  type?: string;
};

const REPORT_LIMIT = 500;

export async function getDetailReport(
  section: ReportSection,
  filters: ReportDetailFilters = {}
): Promise<DetailReport | null> {
  switch (section) {
    case "juridico": {
      const items = await listProcesses({
        status: filters.status,
        riskLevel: filters.risk,
        legalArea: filters.area,
        limit: REPORT_LIMIT,
      });
      return buildProcessDetailReport(items);
    }
    case "contratos": {
      const items = await listContracts({
        status: filters.status,
        contractType: filters.type,
        legalArea: filters.area,
        limit: REPORT_LIMIT,
      });
      return buildContractDetailReport(items);
    }
    case "prazos": {
      const items = await listEvents({
        status: filters.status,
        eventType: filters.type,
      });
      return buildEventDetailReport(items);
    }
    case "financeiro": {
      const items = await listFinancialEntries({
        status: filters.status,
        entryType: filters.type,
      });
      return buildFinancialDetailReport(items);
    }
    case "documentos": {
      const items = await listDocuments({
        category: filters.type,
        visibility: filters.status,
      });
      return buildDocumentDetailReport(items);
    }
    case "escritorios": {
      const items = await listOffices();
      const filtered =
        filters.status === "active" || filters.status === "inactive"
          ? items.filter((item) => item.status === filters.status)
          : items;
      const byArea = filters.area
        ? filtered.filter((item) =>
            item.areas.some(
              (area) => area.toLowerCase() === filters.area!.toLowerCase()
            )
          )
        : filtered;
      return buildOfficeDetailReport(byArea);
    }
    default:
      return null;
  }
}

export async function listReportAreaOptions(
  section: ReportSection
): Promise<string[]> {
  if (section === "juridico") {
    const items = await listProcesses({ limit: REPORT_LIMIT });
    return uniqueSorted(
      items.map((item) => item.legal_area).filter((value): value is string => Boolean(value))
    );
  }

  if (section === "contratos") {
    const items = await listContracts({ limit: REPORT_LIMIT });
    return uniqueSorted(
      items
        .map((item) => item.legal_area)
        .filter((value): value is string => Boolean(value))
    );
  }

  if (section === "escritorios") {
    const items = await listOffices();
    return uniqueSorted(items.flatMap((item) => item.areas ?? []));
  }

  return [];
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "pt-BR")
  );
}
