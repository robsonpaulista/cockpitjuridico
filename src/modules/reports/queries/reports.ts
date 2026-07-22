import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { canAccessFinancial } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { getFinancialSummary } from "@/modules/financial/queries/financial";
import { countEventsByStatus } from "@/modules/events/queries/events";
import { countExpiringContracts } from "@/modules/contracts/queries/contracts";
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
} from "@/modules/contracts/types";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
} from "@/modules/financial/types";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
} from "@/modules/documents/types";
import {
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  isOpenProcessStatus,
} from "@/modules/processes/types";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
} from "@/modules/events/types";
import {
  bucketsFromMap,
  incrementBucket,
} from "@/modules/reports/utils/aggregate";
import type {
  ContractReport,
  DeadlineReport,
  DocumentsReport,
  ExecutiveReport,
  FinancialReport,
  LegalReport,
  OfficesReport,
  ReportBucket,
} from "@/modules/reports/types";

function emptyLegal(): LegalReport {
  return {
    total: 0,
    active: 0,
    highRisk: 0,
    byStatus: [],
    byRisk: [],
    byArea: [],
  };
}

function emptyDeadlines(): DeadlineReport {
  return {
    overdue: 0,
    upcoming7: 0,
    critical: 0,
    byType: [],
    byStatus: [],
  };
}

function emptyContracts(): ContractReport {
  return {
    total: 0,
    active: 0,
    expiringSoon: 0,
    byStatus: [],
    byType: [],
    monthlyValueTotal: 0,
  };
}

function emptyDocuments(): DocumentsReport {
  return {
    total: 0,
    byCategory: [],
    byVisibility: [],
    totalSizeBytes: 0,
  };
}

function emptyOffices(): OfficesReport {
  return {
    totalOffices: 0,
    totalLawyers: 0,
    processesByOffice: [],
    contractsByOffice: [],
  };
}

export async function getExecutiveReport(): Promise<ExecutiveReport> {
  const generatedAt = new Date().toISOString();

  if (!hasSupabaseConfig()) {
    return {
      generatedAt,
      legal: emptyLegal(),
      deadlines: emptyDeadlines(),
      contracts: emptyContracts(),
      financial: null,
      documents: emptyDocuments(),
      offices: emptyOffices(),
    };
  }

  const profile = await getCurrentProfile();
  const includeFinancial = profile
    ? canAccessFinancial(profile.role)
    : false;

  const supabase = await createClient();

  const [
    processesRes,
    eventsRes,
    contractsRes,
    documentsRes,
    officesRes,
    lawyersRes,
    eventCounts,
    expiringCount,
    financialSummary,
    financialEntriesRes,
  ] = await Promise.all([
    supabase
      .from("legal_processes")
      .select("id, status, risk_level, legal_area, office_id")
      .is("deleted_at", null)
      .limit(1000),
    supabase
      .from("legal_events")
      .select("id, status, event_type, priority")
      .is("deleted_at", null)
      .limit(1000),
    supabase
      .from("contracts")
      .select("id, status, contract_type, monthly_value, office_id, ends_at")
      .is("deleted_at", null)
      .limit(1000),
    supabase
      .from("documents")
      .select("id, category, visibility, file_size")
      .is("deleted_at", null)
      .limit(1000),
    supabase
      .from("offices")
      .select("id, legal_name, trade_name")
      .is("deleted_at", null)
      .limit(500),
    supabase
      .from("lawyers")
      .select("id")
      .is("deleted_at", null)
      .limit(1000),
    countEventsByStatus(),
    countExpiringContracts(),
    includeFinancial ? getFinancialSummary() : Promise.resolve(null),
    includeFinancial
      ? supabase
          .from("financial_entries")
          .select("amount, status, entry_type")
          .is("deleted_at", null)
          .limit(1000)
      : Promise.resolve({ data: null, error: null }),
  ]);

  const processes = processesRes.data ?? [];
  const events = eventsRes.data ?? [];
  const contracts = contractsRes.data ?? [];
  const documents = documentsRes.data ?? [];
  const offices = officesRes.data ?? [];
  const lawyers = lawyersRes.data ?? [];
  const financialEntries = financialEntriesRes.data ?? [];

  const officeName = new Map(
    offices.map((office) => [
      office.id,
      office.trade_name || office.legal_name,
    ])
  );

  const statusMap = new Map<string, ReportBucket>();
  const riskMap = new Map<string, ReportBucket>();
  const areaMap = new Map<string, ReportBucket>();
  let active = 0;
  let highRisk = 0;

  for (const process of processes) {
    incrementBucket(
      statusMap,
      process.status,
      PROCESS_STATUS_LABELS[process.status as keyof typeof PROCESS_STATUS_LABELS] ??
        process.status
    );
    incrementBucket(
      riskMap,
      process.risk_level,
      RISK_LEVEL_LABELS[process.risk_level as keyof typeof RISK_LEVEL_LABELS] ??
        process.risk_level
    );
    if (process.legal_area) {
      incrementBucket(areaMap, process.legal_area, process.legal_area);
    }
    if (isOpenProcessStatus(process.status)) active += 1;
    if (process.risk_level === "alto" || process.risk_level === "critico") {
      highRisk += 1;
    }
  }

  const eventTypeMap = new Map<string, ReportBucket>();
  const eventStatusMap = new Map<string, ReportBucket>();
  for (const event of events) {
    incrementBucket(
      eventTypeMap,
      event.event_type,
      EVENT_TYPE_LABELS[event.event_type as keyof typeof EVENT_TYPE_LABELS] ??
        event.event_type
    );
    incrementBucket(
      eventStatusMap,
      event.status,
      EVENT_STATUS_LABELS[event.status as keyof typeof EVENT_STATUS_LABELS] ??
        event.status
    );
  }

  const contractStatusMap = new Map<string, ReportBucket>();
  const contractTypeMap = new Map<string, ReportBucket>();
  let contractActive = 0;
  let monthlyValueTotal = 0;
  for (const contract of contracts) {
    incrementBucket(
      contractStatusMap,
      contract.status,
      CONTRACT_STATUS_LABELS[
        contract.status as keyof typeof CONTRACT_STATUS_LABELS
      ] ?? contract.status
    );
    incrementBucket(
      contractTypeMap,
      contract.contract_type,
      CONTRACT_TYPE_LABELS[
        contract.contract_type as keyof typeof CONTRACT_TYPE_LABELS
      ] ?? contract.contract_type
    );
    if (contract.status === "ativo" || contract.status === "proximo_vencimento") {
      contractActive += 1;
    }
    monthlyValueTotal += Number(contract.monthly_value ?? 0);
  }

  const docCategoryMap = new Map<string, ReportBucket>();
  const docVisibilityMap = new Map<string, ReportBucket>();
  let totalSizeBytes = 0;
  for (const doc of documents) {
    incrementBucket(
      docCategoryMap,
      doc.category,
      DOCUMENT_CATEGORY_LABELS[
        doc.category as keyof typeof DOCUMENT_CATEGORY_LABELS
      ] ?? doc.category
    );
    incrementBucket(
      docVisibilityMap,
      doc.visibility,
      DOCUMENT_VISIBILITY_LABELS[
        doc.visibility as keyof typeof DOCUMENT_VISIBILITY_LABELS
      ] ?? doc.visibility
    );
    totalSizeBytes += Number(doc.file_size ?? 0);
  }

  const processesByOffice = new Map<string, ReportBucket>();
  for (const process of processes) {
    if (!process.office_id) continue;
    incrementBucket(
      processesByOffice,
      process.office_id,
      officeName.get(process.office_id) ?? "Escritório"
    );
  }

  const contractsByOffice = new Map<string, ReportBucket>();
  for (const contract of contracts) {
    if (!contract.office_id) continue;
    incrementBucket(
      contractsByOffice,
      contract.office_id,
      officeName.get(contract.office_id) ?? "Escritório"
    );
  }

  let financial: FinancialReport | null = null;
  if (includeFinancial && financialSummary) {
    const typeMap = new Map<string, ReportBucket>();
    const finStatusMap = new Map<string, ReportBucket>();
    for (const entry of financialEntries) {
      const amount = Number(entry.amount ?? 0);
      incrementBucket(
        typeMap,
        entry.entry_type,
        ENTRY_TYPE_LABELS[
          entry.entry_type as keyof typeof ENTRY_TYPE_LABELS
        ] ?? entry.entry_type,
        amount
      );
      incrementBucket(
        finStatusMap,
        entry.status,
        ENTRY_STATUS_LABELS[
          entry.status as keyof typeof ENTRY_STATUS_LABELS
        ] ?? entry.status,
        amount
      );
    }

    financial = {
      ...financialSummary,
      byType: bucketsFromMap(typeMap),
      byStatus: bucketsFromMap(finStatusMap),
    };
  }

  return {
    generatedAt,
    legal: {
      total: processes.length,
      active,
      highRisk,
      byStatus: bucketsFromMap(statusMap),
      byRisk: bucketsFromMap(riskMap),
      byArea: bucketsFromMap(areaMap).slice(0, 10),
    },
    deadlines: {
      overdue: eventCounts.overdue,
      upcoming7: eventCounts.upcoming7,
      critical: eventCounts.critical,
      byType: bucketsFromMap(eventTypeMap),
      byStatus: bucketsFromMap(eventStatusMap),
    },
    contracts: {
      total: contracts.length,
      active: contractActive,
      expiringSoon: expiringCount,
      byStatus: bucketsFromMap(contractStatusMap),
      byType: bucketsFromMap(contractTypeMap),
      monthlyValueTotal,
    },
    financial,
    documents: {
      total: documents.length,
      byCategory: bucketsFromMap(docCategoryMap),
      byVisibility: bucketsFromMap(docVisibilityMap),
      totalSizeBytes,
    },
    offices: {
      totalOffices: offices.length,
      totalLawyers: lawyers.length,
      processesByOffice: bucketsFromMap(processesByOffice).slice(0, 10),
      contractsByOffice: bucketsFromMap(contractsByOffice).slice(0, 10),
    },
  };
}
