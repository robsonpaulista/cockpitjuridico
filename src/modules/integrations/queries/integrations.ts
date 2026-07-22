import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  mapIntegration,
  mapSyncRun,
  mapWebhook,
} from "@/modules/integrations/utils/mappers";
import type {
  Integration,
  IntegrationSyncRun,
  WebhookEndpoint,
} from "@/modules/integrations/types";

export async function listIntegrations(): Promise<Integration[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("integrations")
    .select("*")
    .is("deleted_at", null)
    .order("provider", { ascending: true });

  if (error || !data) return [];
  return data.map(mapIntegration);
}

export async function getIntegrationById(
  id: string
): Promise<Integration | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("integrations")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapIntegration(data);
}

export async function listSyncRuns(
  integrationId?: string,
  limit = 20
): Promise<IntegrationSyncRun[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("integration_sync_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(limit);

  if (integrationId) {
    query = query.eq("integration_id", integrationId);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapSyncRun);
}

export async function listWebhookEndpoints(): Promise<WebhookEndpoint[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("webhook_endpoints")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapWebhook);
}
