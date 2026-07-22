import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  DOCUMENTS_BUCKET,
} from "@/modules/documents/types";
import {
  mapDocument,
  mapDocumentWithRelations,
} from "@/modules/documents/utils/mappers";
import type {
  LegalDocument,
  LegalDocumentWithRelations,
} from "@/modules/documents/types";

export type DocumentFilters = {
  category?: string;
  visibility?: string;
  processId?: string;
  contractId?: string;
  q?: string;
};

const RELATIONS_SELECT =
  "*, legal_processes(id, title, process_number), contracts(id, title, contract_number), offices(id, legal_name, trade_name)";

export async function listDocuments(
  filters: DocumentFilters = {}
): Promise<LegalDocumentWithRelations[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("documents")
    .select(RELATIONS_SELECT)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.visibility) query = query.eq("visibility", filters.visibility);
  if (filters.processId) query = query.eq("process_id", filters.processId);
  if (filters.contractId) query = query.eq("contract_id", filters.contractId);
  if (filters.q?.trim()) {
    query = query.or(
      `title.ilike.%${filters.q.trim()}%,file_name.ilike.%${filters.q.trim()}%`
    );
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map(mapDocumentWithRelations);
}

export async function getDocumentById(
  id: string
): Promise<LegalDocumentWithRelations | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select(RELATIONS_SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapDocumentWithRelations(data);
}

export async function listDocumentsByProcess(
  processId: string
): Promise<LegalDocument[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("process_id", processId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data.map(mapDocument);
}

export async function listDocumentsByContract(
  contractId: string
): Promise<LegalDocument[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("contract_id", contractId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data.map(mapDocument);
}

export async function createDocumentSignedUrl(
  filePath: string,
  expiresIn = 60 * 10
): Promise<string | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(filePath, expiresIn);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
