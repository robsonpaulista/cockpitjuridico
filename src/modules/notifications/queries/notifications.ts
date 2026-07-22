import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  mapNotification,
  mapPreferences,
} from "@/modules/notifications/utils/mappers";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type AppNotification,
  type NotificationPreferences,
} from "@/modules/notifications/types";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";

export async function listMyNotifications(
  limit = 50
): Promise<AppNotification[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data.map(mapNotification);
}

export async function countUnreadNotifications(): Promise<number> {
  if (!hasSupabaseConfig()) return 0;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) return 0;
  return count ?? 0;
}

export async function getMyNotificationPreferences(): Promise<NotificationPreferences | null> {
  if (!hasSupabaseConfig()) return null;

  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();

  if (error) return null;

  if (!data) {
    return {
      user_id: profile.id,
      organization_id: profile.organization_id,
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      updated_at: new Date().toISOString(),
    };
  }

  return mapPreferences(data);
}
