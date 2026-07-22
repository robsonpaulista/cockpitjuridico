import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { mapLawyer, mapLawyerWithOffice, mapOffice } from "@/modules/offices/utils/mappers";
import type { Lawyer, LawyerWithOffice, Office } from "@/types/office";

export async function listOffices(search?: string): Promise<Office[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("offices")
    .select("*")
    .is("deleted_at", null)
    .order("legal_name", { ascending: true });

  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `legal_name.ilike.${term},trade_name.ilike.${term},cnpj.ilike.${term},city.ilike.${term}`
    );
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapOffice);
}

export async function getOfficeById(id: string): Promise<Office | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("offices")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapOffice(data);
}

export async function listLawyersByOffice(officeId: string): Promise<Lawyer[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lawyers")
    .select("*")
    .eq("office_id", officeId)
    .is("deleted_at", null)
    .order("full_name", { ascending: true });

  if (error || !data) return [];
  return data.map(mapLawyer);
}

export async function listLawyers(search?: string): Promise<LawyerWithOffice[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("lawyers")
    .select("*, offices(id, legal_name, trade_name)")
    .is("deleted_at", null)
    .order("full_name", { ascending: true });

  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `full_name.ilike.${term},email.ilike.${term},oab_number.ilike.${term}`
    );
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapLawyerWithOffice);
}

export async function getLawyerById(id: string): Promise<LawyerWithOffice | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lawyers")
    .select("*, offices(id, legal_name, trade_name)")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapLawyerWithOffice(data);
}
