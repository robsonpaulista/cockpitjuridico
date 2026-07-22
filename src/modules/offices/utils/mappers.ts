import "server-only";
import type { Database } from "@/types/database.types";
import type { Lawyer, LawyerWithOffice, Office } from "@/types/office";

type OfficeRow = Database["public"]["Tables"]["offices"]["Row"];
type LawyerRow = Database["public"]["Tables"]["lawyers"]["Row"];

export function mapOffice(row: OfficeRow): Office {
  return {
    id: row.id,
    organization_id: row.organization_id,
    legal_name: row.legal_name,
    trade_name: row.trade_name,
    cnpj: row.cnpj,
    email: row.email,
    phone: row.phone,
    whatsapp: row.whatsapp,
    website: row.website,
    address: row.address,
    city: row.city,
    state: row.state,
    zip_code: row.zip_code,
    contact_name: row.contact_name,
    areas: row.areas ?? [],
    status: row.status as Office["status"],
    relationship_started_at: row.relationship_started_at,
    internal_manager_id: row.internal_manager_id,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapLawyer(row: LawyerRow): Lawyer {
  return {
    id: row.id,
    organization_id: row.organization_id,
    office_id: row.office_id,
    profile_id: row.profile_id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    whatsapp: row.whatsapp,
    oab_number: row.oab_number,
    oab_state: row.oab_state,
    lawyer_type: row.lawyer_type as Lawyer["lawyer_type"],
    areas: row.areas ?? [],
    status: row.status as Lawyer["status"],
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapLawyerWithOffice(
  row: LawyerRow & {
    offices?: {
      id: string;
      legal_name: string;
      trade_name: string | null;
    } | null;
  }
): LawyerWithOffice {
  return {
    ...mapLawyer(row),
    office: row.offices
      ? {
          id: row.offices.id,
          legal_name: row.offices.legal_name,
          trade_name: row.offices.trade_name,
        }
      : null,
  };
}

export function parseAreas(value?: string): string[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
