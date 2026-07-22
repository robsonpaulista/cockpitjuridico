import type { Database } from "@/types/database.types";
import type {
  Contract,
  ContractAmendment,
  ContractObligation,
  ContractWithRelations,
  ProcessContractLink,
} from "@/modules/contracts/types";

type ContractRow = Database["public"]["Tables"]["contracts"]["Row"];
type AmendmentRow = Database["public"]["Tables"]["contract_amendments"]["Row"];
type ObligationRow = Database["public"]["Tables"]["contract_obligations"]["Row"];
type LinkRow = Database["public"]["Tables"]["process_contracts"]["Row"];

function num(value: number | string | null): number | null {
  if (value === null || value === undefined) return null;
  return Number(value);
}

export function mapContract(row: ContractRow): Contract {
  return {
    id: row.id,
    organization_id: row.organization_id,
    contract_number: row.contract_number,
    title: row.title,
    contract_type: row.contract_type as Contract["contract_type"],
    office_id: row.office_id,
    lawyer_id: row.lawyer_id,
    object: row.object,
    scope: row.scope,
    legal_area: row.legal_area,
    signed_at: row.signed_at,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    notice_period_days: row.notice_period_days,
    auto_renew: row.auto_renew,
    decision_deadline: row.decision_deadline,
    status: row.status as Contract["status"],
    fee_model: row.fee_model as Contract["fee_model"],
    fixed_value: num(row.fixed_value),
    monthly_value: num(row.monthly_value),
    hourly_value: num(row.hourly_value),
    success_fee_percentage: num(row.success_fee_percentage),
    financial_limit: num(row.financial_limit),
    estimated_total_value: num(row.estimated_total_value),
    adjustment_index: row.adjustment_index,
    billing_frequency: row.billing_frequency,
    cost_center: row.cost_center,
    contract_manager_id: row.contract_manager_id,
    legal_responsible_id: row.legal_responsible_id,
    sla: row.sla,
    obligations: row.obligations,
    payment_terms: row.payment_terms,
    relevant_clauses: row.relevant_clauses,
    confidentiality: row.confidentiality as Contract["confidentiality"],
    notes: row.notes,
    closed_at: row.closed_at,
    closure_reason: row.closure_reason,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapContractWithRelations(
  row: ContractRow & {
    offices?: {
      id: string;
      legal_name: string;
      trade_name: string | null;
    } | null;
    lawyers?: { id: string; full_name: string } | null;
  }
): ContractWithRelations {
  return {
    ...mapContract(row),
    office: row.offices ?? null,
    lawyer: row.lawyers ?? null,
  };
}

export function mapAmendment(row: AmendmentRow): ContractAmendment {
  return {
    id: row.id,
    organization_id: row.organization_id,
    contract_id: row.contract_id,
    amendment_number: row.amendment_number,
    amendment_type: row.amendment_type as ContractAmendment["amendment_type"],
    description: row.description,
    signed_at: row.signed_at,
    effective_at: row.effective_at,
    new_end_date: row.new_end_date,
    value_change: num(row.value_change),
    new_success_fee_percentage: num(row.new_success_fee_percentage),
    new_scope: row.new_scope,
    status: row.status,
    created_at: row.created_at,
  };
}

export function mapObligation(row: ObligationRow): ContractObligation {
  return {
    id: row.id,
    organization_id: row.organization_id,
    contract_id: row.contract_id,
    title: row.title,
    description: row.description,
    responsible_id: row.responsible_id,
    due_at: row.due_at,
    recurrence: row.recurrence,
    status: row.status as ContractObligation["status"],
    completed_at: row.completed_at,
    created_at: row.created_at,
  };
}

export function mapProcessContractLink(
  row: LinkRow & {
    legal_processes?: {
      id: string;
      title: string;
      process_number: string | null;
    } | null;
  }
): ProcessContractLink {
  return {
    id: row.id,
    process_id: row.process_id,
    contract_id: row.contract_id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    notes: row.notes,
    process: row.legal_processes ?? null,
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

export function parseOptionalInt(value?: string): number | null {
  if (!value?.trim()) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}
