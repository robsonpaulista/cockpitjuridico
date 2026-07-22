import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { mapProfile } from "@/modules/auth/utils/map-profile";
import type { Profile } from "@/types/auth";

export async function getCurrentProfile(): Promise<Profile | null> {
  if (!hasSupabaseConfig()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapProfile(data);
}

export async function listOrganizationProfiles(): Promise<Profile[]> {
  if (!hasSupabaseConfig()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .is("deleted_at", null)
    .order("full_name", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map(mapProfile);
}

export async function touchLastAccess(userId: string): Promise<void> {
  if (!hasSupabaseConfig()) {
    return;
  }

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ last_access_at: new Date().toISOString() })
    .eq("id", userId);
}
