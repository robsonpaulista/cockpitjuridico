import "server-only";
import type { Database } from "@/types/database.types";
import type {
  LegalProcess,
  ProcessMovement,
  ProcessParty,
} from "@/modules/processes/types";

type ProcessRow = Database["public"]["Tables"]["legal_processes"]["Row"];
type PartyRow = Database["public"]["Tables"]["process_parties"]["Row"];
type MovementRow = Database["public"]["Tables"]["process_movements"]["Row"];

export function mapProcess(row: ProcessRow): LegalProcess {
  return {
    id: row.id,
    organization_id: row.organization_id,
    process_number: row.process_number,
    normalized_process_number: row.normalized_process_number,
    internal_code: row.internal_code,
    title: row.title,
    description: row.description,
    process_type: row.process_type,
    legal_area: row.legal_area,
    process_class: row.process_class,
    subject: row.subject,
    court: row.court,
    court_level: row.court_level,
    jurisdiction: row.jurisdiction,
    court_division: row.court_division,
    state: row.state,
    distribution_date: row.distribution_date,
    received_at: row.received_at,
    status: row.status as LegalProcess["status"],
    current_stage: row.current_stage,
    priority: row.priority as LegalProcess["priority"],
    confidentiality: row.confidentiality as LegalProcess["confidentiality"],
    risk_level: row.risk_level as LegalProcess["risk_level"],
    loss_probability: row.loss_probability as LegalProcess["loss_probability"],
    outcome: row.outcome,
    claim_value: row.claim_value !== null ? Number(row.claim_value) : null,
    estimated_loss:
      row.estimated_loss !== null ? Number(row.estimated_loss) : null,
    provision_value:
      row.provision_value !== null ? Number(row.provision_value) : null,
    recovered_value:
      row.recovered_value !== null ? Number(row.recovered_value) : null,
    last_movement_at: row.last_movement_at,
    last_history_sync_at: row.last_history_sync_at,
    next_deadline_at: row.next_deadline_at,
    internal_responsible_id: row.internal_responsible_id,
    office_id: row.office_id,
    lawyer_id: row.lawyer_id,
    cost_center: row.cost_center,
    requesting_department: row.requesting_department,
    notes: row.notes,
    closed_at: row.closed_at,
    closure_reason: row.closure_reason,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapParty(row: PartyRow): ProcessParty {
  return {
    id: row.id,
    organization_id: row.organization_id,
    process_id: row.process_id,
    party_type: row.party_type as ProcessParty["party_type"],
    person_type: row.person_type as ProcessParty["person_type"],
    name: row.name,
    cpf_cnpj: row.cpf_cnpj,
    email: row.email,
    phone: row.phone,
    representative_name: row.representative_name,
    notes: row.notes,
    created_at: row.created_at,
  };
}

export function mapMovement(row: MovementRow): ProcessMovement {
  return {
    id: row.id,
    organization_id: row.organization_id,
    process_id: row.process_id,
    movement_date: row.movement_date,
    title: row.title,
    description: row.description,
    movement_type: row.movement_type,
    source: row.source as ProcessMovement["source"],
    external_id: row.external_id,
    is_relevant: row.is_relevant,
    creates_deadline: row.creates_deadline,
    visibility: row.visibility,
    created_by: row.created_by,
    created_at: row.created_at,
  };
}

export function parseMoney(value?: string): number | null {
  if (!value?.trim()) return null;
  const normalized = value.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}
