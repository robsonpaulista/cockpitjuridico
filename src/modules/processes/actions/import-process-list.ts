"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { hasSupabaseConfig } from "@/lib/env";
import {
  formatCnjProcessNumber,
  normalizeProcessNumber,
} from "@/lib/formatting/process";
import { createClient } from "@/lib/supabase/server";
import { extractPdfText } from "@/modules/contracts/utils/extract-pdf-text";
import { parseMoney } from "@/modules/processes/utils/mappers";
import {
  parseProcessListText,
  type ProcessListImportDraft,
} from "@/modules/processes/utils/parse-process-list-text";

const MAX_IMPORT_BYTES = 25 * 1024 * 1024;

function canWriteProcesses(role: string): boolean {
  return [
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
  ].includes(role);
}

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

const confirmItemSchema = z.object({
  processNumber: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional(),
  courtDivision: z.string().optional(),
  court: z.string().optional(),
  courtLevel: z.string().optional(),
  jurisdiction: z.string().optional(),
  state: z.string().optional(),
  legalArea: z.string().optional(),
  processType: z.string().optional(),
  processClass: z.string().optional(),
  subject: z.string().optional(),
  status: z.enum([
    "novo",
    "em_analise",
    "ativo",
    "aguardando_documentos",
    "aguardando_decisao",
    "em_recurso",
    "suspenso",
    "acordo",
    "encerrado_favoravel",
    "encerrado_desfavoravel",
    "arquivado",
  ]),
  currentStage: z.string().optional(),
  claimValue: z.string().optional(),
  plaintiff: z.string().nullable().optional(),
  defendant: z.string().nullable().optional(),
  notes: z.string().optional(),
});

const confirmSchema = z.object({
  items: z.array(confirmItemSchema).min(1, "Selecione ao menos um processo"),
});

export async function previewProcessListPdfAction(
  formData: FormData
): Promise<ActionResult<ProcessListImportDraft>> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail("Selecione um PDF com a lista de processos.");
  }

  if (file.size > MAX_IMPORT_BYTES) {
    return fail("Arquivo excede o limite de 25 MB.");
  }

  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return fail("Envie um arquivo PDF.");
  }

  if (hasSupabaseConfig()) {
    const profile = await getCurrentProfile();
    if (!profile || !canWriteProcesses(profile.role)) {
      return fail("Sem permissão para importar processos.");
    }
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { text } = await extractPdfText(bytes);
    if (!text || text.length < 20) {
      return fail(
        "Não foi possível ler o texto do PDF. Verifique se não é só imagem."
      );
    }

    const draft = parseProcessListText(text, { fileName: file.name });
    if (draft.processes.length === 0) {
      return fail(draft.warnings[0] ?? "Nenhum processo encontrado no PDF.");
    }

    return ok(
      draft,
      `${draft.processes.length} processo(s) detectado(s). Revise e confirme a importação.`
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao ler o PDF."));
  }
}

export type ImportProcessesResult = {
  created: Array<{ id: string; processNumber: string }>;
  skipped: Array<{ processNumber: string; reason: string }>;
  failed: Array<{ processNumber: string; reason: string }>;
};

export async function importProcessListAction(
  input: unknown
): Promise<ActionResult<ImportProcessesResult>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canWriteProcesses(profile.role)) {
    return fail("Sem permissão para importar processos.");
  }

  const result: ImportProcessesResult = {
    created: [],
    skipped: [],
    failed: [],
  };

  try {
    const supabase = await createClient();

    for (const item of parsed.data.items) {
      const normalized = normalizeProcessNumber(item.processNumber);
      const formatted =
        formatCnjProcessNumber(normalized) ?? item.processNumber;

      if (normalized.length === 20) {
        const { data: existing } = await supabase
          .from("legal_processes")
          .select("id")
          .eq("organization_id", profile.organization_id)
          .eq("normalized_process_number", normalized)
          .is("deleted_at", null)
          .maybeSingle();

        if (existing) {
          result.skipped.push({
            processNumber: formatted,
            reason: "Já cadastrado",
          });
          continue;
        }
      }

      const { data, error } = await supabase
        .from("legal_processes")
        .insert({
          organization_id: profile.organization_id,
          title: item.title,
          process_number: formatted,
          normalized_process_number:
            normalized.length === 20 ? normalized : null,
          description: item.description || null,
          process_type: item.processType || "Execução fiscal",
          legal_area: item.legalArea || "Tributário",
          process_class: item.processClass || null,
          subject: item.subject || null,
          court: item.court || null,
          court_level: item.courtLevel || null,
          jurisdiction: item.jurisdiction || null,
          court_division: item.courtDivision || null,
          state: item.state || null,
          status: item.status,
          current_stage: item.currentStage || null,
          priority: "normal",
          confidentiality: "normal",
          risk_level: "medio",
          claim_value: parseMoney(item.claimValue),
          internal_responsible_id: profile.id,
          notes: item.notes || null,
          created_by: profile.id,
          updated_by: profile.id,
        })
        .select("id")
        .single();

      if (error || !data) {
        result.failed.push({
          processNumber: formatted,
          reason: error?.message?.includes("legal_processes_org_normalized")
            ? "Já cadastrado"
            : "Falha ao salvar",
        });
        continue;
      }

      await supabase.from("process_movements").insert({
        organization_id: profile.organization_id,
        process_id: data.id,
        title: "Processo importado",
        description: "Importado a partir de lista PDF (TJ/TRF).",
        movement_type: "importacao",
        source: "sistema",
        created_by: profile.id,
      });

      const parties: Array<{
        party_type: "autor" | "reu" | "orgao_publico";
        person_type: "fisica" | "juridica";
        name: string;
      }> = [];

      if (item.plaintiff?.trim()) {
        parties.push({
          party_type: /estado|fazenda|uni[aã]o|procuradoria/i.test(
            item.plaintiff
          )
            ? "orgao_publico"
            : "autor",
          person_type: "juridica",
          name: item.plaintiff.trim(),
        });
      }

      if (item.defendant?.trim()) {
        parties.push({
          party_type: "reu",
          person_type: "juridica",
          name: item.defendant.trim(),
        });
      }

      if (parties.length > 0) {
        await supabase.from("process_parties").insert(
          parties.map((party) => ({
            organization_id: profile.organization_id,
            process_id: data.id,
            party_type: party.party_type,
            person_type: party.person_type,
            name: party.name,
            created_by: profile.id,
          }))
        );
      }

      result.created.push({ id: data.id, processNumber: formatted });
    }

    revalidatePath("/processos");

    const message = [
      result.created.length ? `${result.created.length} criado(s)` : null,
      result.skipped.length ? `${result.skipped.length} já existente(s)` : null,
      result.failed.length ? `${result.failed.length} com falha` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    if (result.created.length === 0 && result.skipped.length === 0) {
      return fail(message || "Nenhum processo foi importado.");
    }

    return ok(result, message || "Importação concluída.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao importar processos."));
  }
}
