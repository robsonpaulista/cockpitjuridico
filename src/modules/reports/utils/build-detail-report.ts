import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { formatFileSize } from "@/modules/documents/utils/mappers";
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  type ContractWithRelations,
} from "@/modules/contracts/types";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
  type LegalDocumentWithRelations,
} from "@/modules/documents/types";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  type LegalEventWithRelations,
} from "@/modules/events/types";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
  type FinancialEntryWithRelations,
} from "@/modules/financial/types";
import {
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  type LegalProcess,
} from "@/modules/processes/types";
import type { Office } from "@/types/office";

export type DetailReportColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
};

export type DetailReportRow = {
  id: string;
  href?: string;
  cells: Record<string, string>;
};

export type DetailReport = {
  columns: DetailReportColumn[];
  rows: DetailReportRow[];
};

function dash(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "—";
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd/MM/yyyy", { locale: ptBR });
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd/MM/yyyy HH:mm", { locale: ptBR });
}

export function buildProcessDetailReport(items: LegalProcess[]): DetailReport {
  return {
    columns: [
      { key: "number", label: "Número" },
      { key: "title", label: "Título" },
      { key: "status", label: "Status" },
      { key: "risk", label: "Risco" },
      { key: "area", label: "Área" },
      { key: "court", label: "Tribunal" },
      { key: "movement", label: "Última movimentação" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/processos/${item.id}`,
      cells: {
        number: dash(item.process_number),
        title: dash(item.title),
        status: PROCESS_STATUS_LABELS[item.status] ?? item.status,
        risk: RISK_LEVEL_LABELS[item.risk_level] ?? item.risk_level,
        area: dash(item.legal_area),
        court: dash(item.court),
        movement: formatDateTime(item.last_movement_at),
      },
    })),
  };
}

export function buildContractDetailReport(
  items: ContractWithRelations[]
): DetailReport {
  return {
    columns: [
      { key: "number", label: "Número" },
      { key: "title", label: "Título" },
      { key: "status", label: "Status" },
      { key: "type", label: "Tipo" },
      { key: "area", label: "Área" },
      { key: "office", label: "Escritório" },
      { key: "monthly", label: "Mensalidade", align: "right" },
      { key: "ends", label: "Vigência até" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/contratos/${item.id}`,
      cells: {
        number: dash(item.contract_number),
        title: dash(item.title),
        status: CONTRACT_STATUS_LABELS[item.status] ?? item.status,
        type: CONTRACT_TYPE_LABELS[item.contract_type] ?? item.contract_type,
        area: dash(item.legal_area),
        office: dash(item.office?.trade_name || item.office?.legal_name),
        monthly:
          item.monthly_value != null
            ? formatCurrencyBRL(item.monthly_value)
            : "—",
        ends: formatDate(item.ends_at),
      },
    })),
  };
}

export function buildEventDetailReport(
  items: LegalEventWithRelations[]
): DetailReport {
  return {
    columns: [
      { key: "title", label: "Título" },
      { key: "type", label: "Tipo" },
      { key: "status", label: "Status" },
      { key: "start", label: "Início" },
      { key: "process", label: "Processo" },
      { key: "office", label: "Escritório" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/agenda/${item.id}`,
      cells: {
        title: dash(item.title),
        type: EVENT_TYPE_LABELS[item.event_type] ?? item.event_type,
        status: EVENT_STATUS_LABELS[item.status] ?? item.status,
        start: formatDateTime(item.start_at),
        process: dash(
          item.process?.process_number || item.process?.title || undefined
        ),
        office: dash(item.office?.trade_name || item.office?.legal_name),
      },
    })),
  };
}

export function buildFinancialDetailReport(
  items: FinancialEntryWithRelations[]
): DetailReport {
  return {
    columns: [
      { key: "type", label: "Tipo" },
      { key: "status", label: "Status" },
      { key: "amount", label: "Valor", align: "right" },
      { key: "due", label: "Vencimento" },
      { key: "process", label: "Processo" },
      { key: "contract", label: "Contrato" },
      { key: "office", label: "Escritório" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/financeiro/${item.id}`,
      cells: {
        type: ENTRY_TYPE_LABELS[item.entry_type] ?? item.entry_type,
        status: ENTRY_STATUS_LABELS[item.status] ?? item.status,
        amount: formatCurrencyBRL(item.amount),
        due: formatDate(item.due_at),
        process: dash(
          item.process?.process_number || item.process?.title || undefined
        ),
        contract: dash(
          item.contract?.contract_number || item.contract?.title || undefined
        ),
        office: dash(item.office?.trade_name || item.office?.legal_name),
      },
    })),
  };
}

export function buildDocumentDetailReport(
  items: LegalDocumentWithRelations[]
): DetailReport {
  return {
    columns: [
      { key: "title", label: "Título" },
      { key: "category", label: "Categoria" },
      { key: "visibility", label: "Visibilidade" },
      { key: "size", label: "Tamanho", align: "right" },
      { key: "process", label: "Processo" },
      { key: "contract", label: "Contrato" },
      { key: "created", label: "Criado em" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/documentos/${item.id}`,
      cells: {
        title: dash(item.title),
        category: DOCUMENT_CATEGORY_LABELS[item.category] ?? item.category,
        visibility:
          DOCUMENT_VISIBILITY_LABELS[item.visibility] ?? item.visibility,
        size: formatFileSize(item.file_size),
        process: dash(
          item.process?.process_number || item.process?.title || undefined
        ),
        contract: dash(
          item.contract?.contract_number || item.contract?.title || undefined
        ),
        created: formatDateTime(item.created_at),
      },
    })),
  };
}

export function buildOfficeDetailReport(items: Office[]): DetailReport {
  return {
    columns: [
      { key: "name", label: "Nome" },
      { key: "status", label: "Status" },
      { key: "cnpj", label: "CNPJ" },
      { key: "city", label: "Cidade" },
      { key: "areas", label: "Áreas" },
      { key: "contact", label: "Contato" },
    ],
    rows: items.map((item) => ({
      id: item.id,
      href: `/escritorios/${item.id}`,
      cells: {
        name: dash(item.trade_name || item.legal_name),
        status: item.status === "active" ? "Ativo" : "Inativo",
        cnpj: dash(item.cnpj),
        city: [item.city, item.state].filter(Boolean).join("/") || "—",
        areas: item.areas?.length ? item.areas.join(", ") : "—",
        contact: dash(item.contact_name || item.email),
      },
    })),
  };
}

export function detailReportToMatrix(report: DetailReport): string[][] {
  return [
    report.columns.map((column) => column.label),
    ...report.rows.map((row) =>
      report.columns.map((column) => row.cells[column.key] ?? "")
    ),
  ];
}
