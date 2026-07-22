import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { mapEvent, mapEventWithRelations } from "@/modules/events/utils/mappers";
import type {
  LegalEvent,
  LegalEventWithRelations,
} from "@/modules/events/types";

export type EventFilters = {
  status?: string;
  eventType?: string;
  processId?: string;
  officeId?: string;
  from?: string;
  to?: string;
  upcomingDays?: number;
  overdueOnly?: boolean;
};

export async function listEvents(
  filters: EventFilters = {}
): Promise<LegalEventWithRelations[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_events");

  let query = supabase
    .from("legal_events")
    .select(
      "*, legal_processes(id, title, process_number), offices(id, legal_name, trade_name)"
    )
    .is("deleted_at", null)
    .order("start_at", { ascending: true })
    .limit(200);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.eventType) query = query.eq("event_type", filters.eventType);
  if (filters.processId) query = query.eq("process_id", filters.processId);
  if (filters.officeId) query = query.eq("office_id", filters.officeId);

  if (filters.overdueOnly) {
    query = query.eq("status", "vencido");
  }

  if (filters.upcomingDays !== undefined) {
    const now = new Date();
    const until = new Date();
    until.setDate(until.getDate() + filters.upcomingDays);
    query = query
      .gte("start_at", now.toISOString())
      .lte("start_at", until.toISOString())
      .in("status", ["pendente", "em_andamento"]);
  }

  if (filters.from) query = query.gte("start_at", filters.from);
  if (filters.to) query = query.lte("start_at", filters.to);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapEventWithRelations);
}

export async function getEventById(
  id: string
): Promise<LegalEventWithRelations | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("legal_events")
    .select(
      "*, legal_processes(id, title, process_number), offices(id, legal_name, trade_name)"
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapEventWithRelations(data);
}

export async function listUrgentEvents(
  limit = 8
): Promise<LegalEventWithRelations[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_events");

  const until = new Date();
  until.setDate(until.getDate() + 7);

  const { data, error } = await supabase
    .from("legal_events")
    .select(
      "*, legal_processes(id, title, process_number), offices(id, legal_name, trade_name)"
    )
    .is("deleted_at", null)
    .in("status", ["pendente", "em_andamento", "vencido"])
    .lte("start_at", until.toISOString())
    .order("start_at", { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  return data.map(mapEventWithRelations);
}

export async function countEventsByStatus(): Promise<{
  overdue: number;
  upcoming7: number;
  critical: number;
}> {
  if (!hasSupabaseConfig()) {
    return { overdue: 0, upcoming7: 0, critical: 0 };
  }

  const supabase = await createClient();
  await supabase.rpc("mark_overdue_events");

  const now = new Date().toISOString();
  const until = new Date();
  until.setDate(until.getDate() + 7);

  const [overdueRes, upcomingRes, criticalRes] = await Promise.all([
    supabase
      .from("legal_events")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("status", "vencido"),
    supabase
      .from("legal_events")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .in("status", ["pendente", "em_andamento"])
      .gte("start_at", now)
      .lte("start_at", until.toISOString()),
    supabase
      .from("legal_events")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .in("status", ["pendente", "em_andamento", "vencido"])
      .eq("priority", "critica"),
  ]);

  return {
    overdue: overdueRes.count ?? 0,
    upcoming7: upcomingRes.count ?? 0,
    critical: criticalRes.count ?? 0,
  };
}

export async function listEventsByProcess(
  processId: string
): Promise<LegalEvent[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("legal_events")
    .select("*")
    .eq("process_id", processId)
    .is("deleted_at", null)
    .order("start_at", { ascending: true });

  if (error || !data) return [];
  return data.map(mapEvent);
}
