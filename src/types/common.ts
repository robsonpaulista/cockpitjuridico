export type SoftDeletable = {
  deleted_at: string | null;
};

export type Auditable = {
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
};

export type OrganizationScoped = {
  organization_id: string;
};

export type EntityStatus = "active" | "inactive";

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };
