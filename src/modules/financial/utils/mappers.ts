import type { Database } from "@/types/database.types";
import type {
  FinancialEntry,
  FinancialEntryWithRelations,
} from "@/modules/financial/types";

type EntryRow = Database["public"]["Tables"]["financial_entries"]["Row"];

function num(value: number | string | null): number {
  return Number(value ?? 0);
}

export function mapFinancialEntry(row: EntryRow): FinancialEntry {
  return {
    id: row.id,
    organization_id: row.organization_id,
    contract_id: row.contract_id,
    process_id: row.process_id,
    office_id: row.office_id,
    lawyer_id: row.lawyer_id,
    entry_type: row.entry_type as FinancialEntry["entry_type"],
    competence: row.competence,
    due_at: row.due_at,
    amount: num(row.amount),
    status: row.status as FinancialEntry["status"],
    invoice_number: row.invoice_number,
    paid_at: row.paid_at,
    payment_method: row.payment_method,
    cost_center: row.cost_center,
    notes: row.notes,
    approved_by: row.approved_by,
    approved_at: row.approved_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapFinancialEntryWithRelations(
  row: EntryRow & {
    contracts?: {
      id: string;
      title: string;
      contract_number: string;
    } | null;
    legal_processes?: {
      id: string;
      title: string;
      process_number: string | null;
    } | null;
    offices?: {
      id: string;
      legal_name: string;
      trade_name: string | null;
    } | null;
  }
): FinancialEntryWithRelations {
  return {
    ...mapFinancialEntry(row),
    contract: row.contracts ?? null,
    process: row.legal_processes ?? null,
    office: row.offices ?? null,
  };
}

export function parseMoney(value?: string): number | null {
  if (!value?.trim()) return null;
  const normalized = value
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}
