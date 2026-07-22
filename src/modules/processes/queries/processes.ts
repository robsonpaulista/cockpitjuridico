import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  mapMovement,
  mapParty,
  mapProcess,
} from "@/modules/processes/utils/mappers";
import type {
  LegalProcess,
  ProcessMovement,
  ProcessParty,
} from "@/modules/processes/types";

export type ProcessFilters = {
  q?: string;
  status?: string;
  riskLevel?: string;
  officeId?: string;
  legalArea?: string;
  limit?: number;
};

export async function listProcesses(
  filters: ProcessFilters = {}
): Promise<LegalProcess[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("legal_processes")
    .select("*")
    .is("deleted_at", null)
    .order("last_movement_at", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false })
    .limit(filters.limit ?? 100);

  if (filters.status === "abertos" || filters.status === "open") {
    query = query.in("status", [
      "novo",
      "em_analise",
      "ativo",
      "aguardando_documentos",
      "aguardando_decisao",
      "em_recurso",
      "suspenso",
      "acordo",
    ]);
  } else if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.riskLevel) query = query.eq("risk_level", filters.riskLevel);
  if (filters.officeId) query = query.eq("office_id", filters.officeId);
  if (filters.legalArea) query = query.eq("legal_area", filters.legalArea);

  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    const normalized = filters.q.replace(/\D/g, "");
    query = query.or(
      [
        `title.ilike.${term}`,
        `process_number.ilike.${term}`,
        `internal_code.ilike.${term}`,
        `subject.ilike.${term}`,
        normalized ? `normalized_process_number.ilike.%${normalized}%` : null,
      ]
        .filter(Boolean)
        .join(",")
    );
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapProcess);
}

export async function getProcessById(id: string): Promise<LegalProcess | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("legal_processes")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapProcess(data);
}

export async function listProcessParties(
  processId: string
): Promise<ProcessParty[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("process_parties")
    .select("*")
    .eq("process_id", processId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return data.map(mapParty);
}

export async function listProcessMovements(
  processId: string
): Promise<ProcessMovement[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("process_movements")
    .select("*")
    .eq("process_id", processId)
    .is("deleted_at", null)
    .order("movement_date", { ascending: false });

  if (error || !data) return [];
  return data.map(mapMovement);
}
