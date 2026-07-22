import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  mapFinancialEntry,
  mapFinancialEntryWithRelations,
} from "@/modules/financial/utils/mappers";
import type {
  FinancialEntry,
  FinancialEntryWithRelations,
  FinancialSummary,
} from "@/modules/financial/types";

export type FinancialFilters = {
  status?: string;
  entryType?: string;
  officeId?: string;
  overdueOnly?: boolean;
  month?: string;
};

export async function listFinancialEntries(
  filters: FinancialFilters = {}
): Promise<FinancialEntryWithRelations[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_financial_entries");

  let query = supabase
    .from("financial_entries")
    .select(
      "*, contracts(id, title, contract_number), legal_processes(id, title, process_number), offices(id, legal_name, trade_name)"
    )
    .is("deleted_at", null)
    .order("due_at", { ascending: true })
    .limit(200);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.entryType) query = query.eq("entry_type", filters.entryType);
  if (filters.officeId) query = query.eq("office_id", filters.officeId);
  if (filters.overdueOnly) query = query.eq("status", "vencido");

  if (filters.month) {
    const start = `${filters.month}-01`;
    const endDate = new Date(`${filters.month}-01T00:00:00`);
    endDate.setMonth(endDate.getMonth() + 1);
    const end = endDate.toISOString().slice(0, 10);
    query = query.gte("due_at", start).lt("due_at", end);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapFinancialEntryWithRelations);
}

export async function getFinancialEntryById(
  id: string
): Promise<FinancialEntryWithRelations | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("financial_entries")
    .select(
      "*, contracts(id, title, contract_number), legal_processes(id, title, process_number), offices(id, legal_name, trade_name)"
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapFinancialEntryWithRelations(data);
}

export async function getFinancialSummary(): Promise<FinancialSummary> {
  if (!hasSupabaseConfig()) {
    return {
      monthExpense: 0,
      overdueAmount: 0,
      overdueCount: 0,
      pendingAmount: 0,
      paidMonth: 0,
      provisionTotal: 0,
      recoveredTotal: 0,
    };
  }

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_financial_entries");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    .toISOString()
    .slice(0, 10);

  const { data, error } = await supabase
    .from("financial_entries")
    .select("amount, status, entry_type, due_at, paid_at")
    .is("deleted_at", null);

  if (error || !data) {
    return {
      monthExpense: 0,
      overdueAmount: 0,
      overdueCount: 0,
      pendingAmount: 0,
      paidMonth: 0,
      provisionTotal: 0,
      recoveredTotal: 0,
    };
  }

  const expenseTypes = new Set([
    "parcela_contratual",
    "mensalidade",
    "honorario_fixo",
    "honorario_exito",
    "custas",
    "despesa_processual",
    "reembolso",
    "outro",
  ]);

  let monthExpense = 0;
  let overdueAmount = 0;
  let overdueCount = 0;
  let pendingAmount = 0;
  let paidMonth = 0;
  let provisionTotal = 0;
  let recoveredTotal = 0;

  for (const entry of data) {
    const amount = Number(entry.amount ?? 0);

    if (entry.status === "vencido") {
      overdueAmount += amount;
      overdueCount += 1;
    }

    if (
      ["previsto", "aguardando_documento", "aguardando_aprovacao", "aprovado", "vencido"].includes(
        entry.status
      )
    ) {
      pendingAmount += amount;
    }

    if (
      entry.status === "pago" &&
      entry.paid_at &&
      entry.paid_at >= monthStart &&
      entry.paid_at < nextMonth &&
      expenseTypes.has(entry.entry_type)
    ) {
      paidMonth += amount;
      monthExpense += amount;
    }

    if (
      expenseTypes.has(entry.entry_type) &&
      entry.due_at >= monthStart &&
      entry.due_at < nextMonth &&
      entry.status !== "cancelado"
    ) {
      if (entry.status !== "pago") {
        monthExpense += amount;
      }
    }

    if (entry.entry_type === "provisao" || entry.entry_type === "contingencia") {
      if (entry.status !== "cancelado") {
        provisionTotal += amount;
      }
    }

    if (entry.entry_type === "recuperacao" && entry.status === "pago") {
      recoveredTotal += amount;
    }
  }

  return {
    monthExpense,
    overdueAmount,
    overdueCount,
    pendingAmount,
    paidMonth,
    provisionTotal,
    recoveredTotal,
  };
}

export async function listOverdueFinancialEntries(
  limit = 6
): Promise<FinancialEntry[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_financial_entries");

  const { data, error } = await supabase
    .from("financial_entries")
    .select("*")
    .is("deleted_at", null)
    .eq("status", "vencido")
    .order("due_at", { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  return data.map(mapFinancialEntry);
}
