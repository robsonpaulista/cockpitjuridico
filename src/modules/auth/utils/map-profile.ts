import "server-only";
import type { Profile, UserRole, UserStatus } from "@/types/auth";
import type { Database } from "@/types/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    organization_id: row.organization_id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    avatar_url: row.avatar_url,
    role: row.role as UserRole,
    office_id: row.office_id,
    lawyer_id: row.lawyer_id,
    status: row.status as UserStatus,
    last_access_at: row.last_access_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
