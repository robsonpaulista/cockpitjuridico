"use server";

import { revalidatePath } from "next/cache";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { env, hasSupabaseConfig } from "@/lib/env";
import { normalizeDocument } from "@/lib/formatting/process";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { extractPdfText } from "@/modules/contracts/utils/extract-pdf-text";
import { findMatchingOffice } from "@/modules/contracts/utils/match-office";
import {
  parseContractText,
  type ContractImportDraft,
} from "@/modules/contracts/utils/parse-contract-text";

const MAX_IMPORT_BYTES = 25 * 1024 * 1024;

function canImportContracts(role: string): boolean {
  return ["superadmin", "admin_juridico", "gestor_juridico"].includes(role);
}

function officeDisplayNames(contracted: string): {
  legalName: string;
  tradeName: string;
} {
  const legalName = contracted.replace(/,\s*/g, " ").replace(/\s+/g, " ").trim();
  const tradeName =
    legalName.split(/\s+SOCIEDADE\s+DE\s+ADVOGADOS/i)[0]?.trim() || legalName;
  return { legalName, tradeName };
}

async function resolveOfficeForDraft(
  draft: ContractImportDraft,
  organizationId: string,
  userId: string
): Promise<ContractImportDraft> {
  if (!draft.parties.contracted) {
    draft.warnings.push(
      "Sem escritório no PDF — selecione manualmente no formulário."
    );
    return draft;
  }

  const supabase =
    env.supabaseServiceRoleKey != null && env.supabaseServiceRoleKey !== ""
      ? createAdminClient()
      : await createClient();

  const { data: offices, error: listError } = await supabase
    .from("offices")
    .select("id, legal_name, trade_name, cnpj")
    .eq("organization_id", organizationId)
    .is("deleted_at", null);

  if (listError) {
    draft.warnings.push(
      `Não foi possível consultar Escritórios: ${listError.message}`
    );
  }

  const matched = findMatchingOffice(offices ?? [], {
    name: draft.parties.contracted,
    cnpj: draft.parties.contractedCnpj,
  });

  if (matched) {
    draft.officeId = matched.id;
    draft.resolvedOffice = {
      id: matched.id,
      legal_name: matched.legal_name,
      trade_name: matched.trade_name,
      created: false,
    };
    draft.highlights.push({
      label: "Escritório vinculado",
      value: matched.trade_name || matched.legal_name,
    });
    return draft;
  }

  const { legalName, tradeName } = officeDisplayNames(draft.parties.contracted);
  const cnpj = draft.parties.contractedCnpj
    ? normalizeDocument(draft.parties.contractedCnpj)
    : null;
  const areas = draft.legalArea ? [draft.legalArea] : [];

  const { data: created, error } = await supabase
    .from("offices")
    .insert({
      organization_id: organizationId,
      legal_name: legalName,
      trade_name: tradeName,
      cnpj: cnpj || null,
      address: draft.parties.contractedAddress,
      city: draft.parties.contractedCity,
      state: draft.parties.contractedState,
      zip_code: draft.parties.contractedZip
        ? normalizeDocument(draft.parties.contractedZip)
        : null,
      contact_name: draft.parties.contractedContact,
      areas,
      notes:
        "Criado automaticamente na importação de contrato PDF. Revise os dados em Escritórios.",
      status: "active",
      created_by: userId,
      updated_by: userId,
    })
    .select("id, legal_name, trade_name")
    .single();

  if (error || !created) {
    draft.warnings.push(
      `Escritório "${legalName}" identificado no PDF, mas não foi cadastrado em Escritórios${
        error?.message ? `: ${error.message}` : ""
      }. Cadastre-o e selecione no formulário.`
    );
    return draft;
  }

  revalidatePath("/escritorios");
  draft.officeId = created.id;
  draft.resolvedOffice = {
    id: created.id,
    legal_name: created.legal_name,
    trade_name: created.trade_name,
    created: true,
  };
  draft.highlights.push({
    label: "Escritório criado em /escritorios",
    value: created.trade_name || created.legal_name,
  });
  if (cnpj) {
    draft.highlights.push({
      label: "CNPJ do escritório",
      value: draft.parties.contractedCnpj ?? cnpj,
    });
  }
  return draft;
}

export async function importContractPdfAction(
  formData: FormData
): Promise<ActionResult<ContractImportDraft>> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail("Selecione um PDF de contrato.");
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

  let profile: Awaited<ReturnType<typeof getCurrentProfile>> = null;
  if (hasSupabaseConfig()) {
    profile = await getCurrentProfile();
    if (!profile || !canImportContracts(profile.role)) {
      return fail("Sem permissão para importar contratos.");
    }
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { text, totalPages } = await extractPdfText(bytes);

    if (!text || text.length < 40) {
      return fail(
        "Não foi possível ler o texto do PDF. Verifique se o arquivo não é só imagem/escaneado."
      );
    }

    let draft = parseContractText(text, { fileName: file.name });
    if (totalPages > 0) {
      draft.highlights.unshift({
        label: "Páginas",
        value: String(totalPages),
      });
    }

    if (profile) {
      draft = await resolveOfficeForDraft(
        draft,
        profile.organization_id,
        profile.id
      );
    }

    const officeMsg = draft.resolvedOffice?.created
      ? " Escritório criado em Escritórios e já selecionado no formulário."
      : draft.resolvedOffice
        ? " Escritório existente vinculado."
        : "";

    return ok(
      draft,
      (draft.warnings.length
        ? "PDF lido com avisos — revise os campos antes de salvar."
        : "Dados extraídos do PDF. Revise e salve o contrato.") + officeMsg
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao importar o PDF."));
  }
}
