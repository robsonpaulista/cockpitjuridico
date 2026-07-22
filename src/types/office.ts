export type EntityStatus = "active" | "inactive";

export type Office = {
  id: string;
  organization_id: string;
  legal_name: string;
  trade_name: string | null;
  cnpj: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  contact_name: string | null;
  areas: string[];
  status: EntityStatus;
  relationship_started_at: string | null;
  internal_manager_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type LawyerType = "interno" | "externo";

export type Lawyer = {
  id: string;
  organization_id: string;
  office_id: string | null;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  oab_number: string | null;
  oab_state: string | null;
  lawyer_type: LawyerType;
  areas: string[];
  status: EntityStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type LawyerWithOffice = Lawyer & {
  office?: Pick<Office, "id" | "legal_name" | "trade_name"> | null;
};
