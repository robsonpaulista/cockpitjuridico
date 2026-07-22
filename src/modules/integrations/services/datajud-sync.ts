import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret } from "@/lib/crypto/secrets";
import type { Database } from "@/types/database.types";
import { fetchDatajudProcess } from "@/modules/integrations/services/datajud-client";
import { inferProcessStatusFromDatajudMovements } from "@/modules/integrations/utils/map-datajud-status";

type AdminLike = SupabaseClient<Database>;

export type ProcessMovementSyncResult = {
  processId: string;
  processNumber: string;
  inserted: number;
  skipped: number;
  found: boolean;
  error?: string;
};

function readApiKey(secretsEncrypted: string | null | undefined): string | null {
  if (!secretsEncrypted) return null;
  try {
    const parsed = JSON.parse(decryptSecret(secretsEncrypted)) as {
      apiKey?: string;
    };
    return parsed.apiKey?.trim() || null;
  } catch {
    return null;
  }
}

function isMissingHistorySyncColumnError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message?: unknown }).message === "string"
        ? (error as { message: string }).message
        : String(error ?? "");
  return (
    message.includes("last_history_sync_at") &&
    (message.toLowerCase().includes("column") ||
      message.toLowerCase().includes("schema cache"))
  );
}

export const MISSING_HISTORY_SYNC_COLUMN_MESSAGE =
  "Falta a coluna last_history_sync_at no banco. Execute no SQL Editor do Supabase: alter table public.legal_processes add column if not exists last_history_sync_at timestamptz;";

async function updateProcessAfterHistorySync(options: {
  supabase: AdminLike;
  organizationId: string;
  processId: string;
  patch: Record<string, unknown>;
}): Promise<void> {
  const { error } = await options.supabase
    .from("legal_processes")
    .update({
      ...options.patch,
      last_history_sync_at: new Date().toISOString(),
    })
    .eq("id", options.processId)
    .eq("organization_id", options.organizationId);

  if (!error) return;

  if (isMissingHistorySyncColumnError(error)) {
    throw new Error(MISSING_HISTORY_SYNC_COLUMN_MESSAGE);
  }

  throw error;
}

export async function syncProcessMovementsFromDatajud(options: {
  supabase: AdminLike;
  organizationId: string;
  processId: string;
  processNumber: string;
  apiUrl?: string | null;
  secretsEncrypted?: string | null;
  userId?: string | null;
}): Promise<ProcessMovementSyncResult> {
  const apiKey = readApiKey(options.secretsEncrypted);
  if (!apiKey) {
    return {
      processId: options.processId,
      processNumber: options.processNumber,
      inserted: 0,
      skipped: 0,
      found: false,
      error: "API Key do DataJud não configurada em Integrações.",
    };
  }

  try {
    const result = await fetchDatajudProcess({
      processNumber: options.processNumber,
      apiKey,
      apiUrl: options.apiUrl,
    });

    if (!result) {
      await updateProcessAfterHistorySync({
        supabase: options.supabase,
        organizationId: options.organizationId,
        processId: options.processId,
        patch: { updated_at: new Date().toISOString() },
      });

      return {
        processId: options.processId,
        processNumber: options.processNumber,
        inserted: 0,
        skipped: 0,
        found: false,
      };
    }

    let inserted = 0;
    let skipped = 0;

    // Insere do mais antigo ao mais recente
    const ordered = [...result.movements].sort(
      (a, b) =>
        new Date(a.movementDate).getTime() - new Date(b.movementDate).getTime()
    );

    for (const movement of ordered) {
      const { error } = await options.supabase.from("process_movements").insert({
        organization_id: options.organizationId,
        process_id: options.processId,
        title: movement.title,
        description: movement.description,
        movement_type: movement.movementType,
        movement_date: movement.movementDate,
        source: "integracao",
        external_id: movement.externalId,
        is_relevant: false,
        creates_deadline: false,
        created_by: options.userId ?? null,
      });

      if (error) {
        if (
          error.message.includes("process_movements_external_uidx") ||
          error.code === "23505" ||
          error.message.toLowerCase().includes("duplicate")
        ) {
          skipped += 1;
          continue;
        }
        throw error;
      }
      inserted += 1;
    }

    // Garante a data da movimentação judicial mais recente (ignora source=sistema)
    const { data: maxRow } = await options.supabase
      .from("process_movements")
      .select("movement_date")
      .eq("process_id", options.processId)
      .neq("source", "sistema")
      .order("movement_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    const lastMovementAt = maxRow?.movement_date ?? null;
    const latestFromApi = result.movements[0] ?? null;
    const inferredStatus = inferProcessStatusFromDatajudMovements(
      result.movements,
      "ativo"
    );

    const processPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      last_movement_at: lastMovementAt,
      status: inferredStatus,
    };
    if (latestFromApi?.title) {
      processPatch.current_stage = latestFromApi.title.slice(0, 180);
    }
    if (result.className) processPatch.process_class = result.className;
    if (result.subject) processPatch.subject = result.subject;
    if (result.courtDivision) processPatch.court_division = result.courtDivision;
    if (result.filingDate) processPatch.distribution_date = result.filingDate;
    if (result.claimValue != null && result.claimValue > 0) {
      processPatch.claim_value = result.claimValue;
    }

    await updateProcessAfterHistorySync({
      supabase: options.supabase,
      organizationId: options.organizationId,
      processId: options.processId,
      patch: processPatch,
    });

    return {
      processId: options.processId,
      processNumber: options.processNumber,
      inserted,
      skipped,
      found: true,
    };
  } catch (error) {
    return {
      processId: options.processId,
      processNumber: options.processNumber,
      inserted: 0,
      skipped: 0,
      found: false,
      error: error instanceof Error ? error.message : "Falha na consulta DataJud.",
    };
  }
}

export async function syncOrganizationProcessesFromDatajud(options: {
  supabase: AdminLike;
  organizationId: string;
  apiUrl?: string | null;
  secretsEncrypted?: string | null;
  userId?: string | null;
  limit?: number;
}): Promise<{
  processed: number;
  inserted: number;
  skipped: number;
  missing: number;
  errors: string[];
}> {
  const { data: processes } = await options.supabase
    .from("legal_processes")
    .select("id, process_number, normalized_process_number")
    .eq("organization_id", options.organizationId)
    .is("deleted_at", null)
    .not("normalized_process_number", "is", null)
    .order("updated_at", { ascending: false })
    .limit(options.limit ?? 50);

  let processed = 0;
  let inserted = 0;
  let skipped = 0;
  let missing = 0;
  const errors: string[] = [];

  for (const process of processes ?? []) {
    const number =
      process.normalized_process_number || process.process_number || "";
    if (!number) continue;

    processed += 1;
    const result = await syncProcessMovementsFromDatajud({
      supabase: options.supabase,
      organizationId: options.organizationId,
      processId: process.id,
      processNumber: number,
      apiUrl: options.apiUrl,
      secretsEncrypted: options.secretsEncrypted,
      userId: options.userId,
    });

    inserted += result.inserted;
    skipped += result.skipped;
    if (!result.found && !result.error) missing += 1;
    if (result.error) {
      errors.push(`${result.processNumber}: ${result.error}`);
      if (result.error.includes("last_history_sync_at")) {
        break;
      }
    }

    // Evita rajada na API pública
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  return { processed, inserted, skipped, missing, errors };
}
