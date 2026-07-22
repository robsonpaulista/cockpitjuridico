import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import type { Json } from "@/types/database.types";

export type AuditLogEntry = {
  id: string;
  organization_id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: Json | null;
  new_data: Json | null;
  created_at: string;
  actor_name: string | null;
};

export async function listAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select(
      "id, organization_id, user_id, action, entity_type, entity_id, old_data, new_data, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  const userIds = [
    ...new Set(
      data
        .map((row) => row.user_id)
        .filter((value): value is string => Boolean(value))
    ),
  ];

  const namesById = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);

    for (const profile of profiles ?? []) {
      namesById.set(profile.id, profile.full_name);
    }
  }

  return data.map((row) => ({
    id: row.id,
    organization_id: row.organization_id,
    user_id: row.user_id,
    action: row.action,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    old_data: row.old_data,
    new_data: row.new_data,
    created_at: row.created_at,
    actor_name: row.user_id ? (namesById.get(row.user_id) ?? null) : null,
  }));
}
