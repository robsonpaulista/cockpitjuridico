import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  mapAmendment,
  mapContract,
  mapContractWithRelations,
  mapObligation,
  mapProcessContractLink,
} from "@/modules/contracts/utils/mappers";
import type {
  Contract,
  ContractAmendment,
  ContractObligation,
  ContractWithRelations,
  ProcessContractLink,
} from "@/modules/contracts/types";

export type ContractFilters = {
  q?: string;
  status?: string;
  contractType?: string;
  legalArea?: string;
  officeId?: string;
  expiringSoon?: boolean;
  limit?: number;
};

export async function listContracts(
  filters: ContractFilters = {}
): Promise<ContractWithRelations[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  await supabase.rpc("mark_expiring_contracts");

  let query = supabase
    .from("contracts")
    .select("*, offices(id, legal_name, trade_name), lawyers(id, full_name)")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(filters.limit ?? 100);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.contractType) query = query.eq("contract_type", filters.contractType);
  if (filters.legalArea) query = query.eq("legal_area", filters.legalArea);
  if (filters.officeId) query = query.eq("office_id", filters.officeId);
  if (filters.expiringSoon) {
    query = query.in("status", ["proximo_vencimento", "ativo"]);
    const until = new Date();
    until.setDate(until.getDate() + 30);
    query = query
      .not("ends_at", "is", null)
      .lte("ends_at", until.toISOString().slice(0, 10));
  }

  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    query = query.or(
      `title.ilike.${term},contract_number.ilike.${term},object.ilike.${term}`
    );
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapContractWithRelations);
}

export async function getContractById(
  id: string
): Promise<ContractWithRelations | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("*, offices(id, legal_name, trade_name), lawyers(id, full_name)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapContractWithRelations(data);
}

export async function listContractAmendments(
  contractId: string
): Promise<ContractAmendment[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contract_amendments")
    .select("*")
    .eq("contract_id", contractId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapAmendment);
}

export async function listContractObligations(
  contractId: string
): Promise<ContractObligation[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contract_obligations")
    .select("*")
    .eq("contract_id", contractId)
    .is("deleted_at", null)
    .order("due_at", { ascending: true });

  if (error || !data) return [];
  return data.map(mapObligation);
}

export async function listContractProcesses(
  contractId: string
): Promise<ProcessContractLink[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("process_contracts")
    .select("*, legal_processes(id, title, process_number)")
    .eq("contract_id", contractId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapProcessContractLink);
}

export async function countExpiringContracts(): Promise<number> {
  if (!hasSupabaseConfig()) return 0;

  const supabase = await createClient();
  await supabase.rpc("mark_expiring_contracts");

  const until = new Date();
  until.setDate(until.getDate() + 30);

  const { count } = await supabase
    .from("contracts")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .in("status", ["ativo", "proximo_vencimento"])
    .not("ends_at", "is", null)
    .lte("ends_at", until.toISOString().slice(0, 10))
    .gte("ends_at", new Date().toISOString().slice(0, 10));

  return count ?? 0;
}

export async function listExpiringContracts(
  limit = 6
): Promise<Contract[]> {
  if (!hasSupabaseConfig()) return [];

  const until = new Date();
  until.setDate(until.getDate() + 30);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("*")
    .is("deleted_at", null)
    .in("status", ["ativo", "proximo_vencimento"])
    .not("ends_at", "is", null)
    .lte("ends_at", until.toISOString().slice(0, 10))
    .gte("ends_at", new Date().toISOString().slice(0, 10))
    .order("ends_at", { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  return data.map(mapContract);
}
