"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  documentMetaSchema,
  updateDocumentSchema,
} from "@/modules/documents/schemas/document";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  DOCUMENTS_BUCKET,
  MAX_DOCUMENT_SIZE_BYTES,
} from "@/modules/documents/types";
import {
  parseTags,
  sanitizeFileName,
} from "@/modules/documents/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

function canManageDocuments(role: string): boolean {
  return [
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
    "financeiro",
  ].includes(role);
}

function canDeleteDocuments(role: string): boolean {
  return ["superadmin", "admin_juridico", "gestor_juridico"].includes(role);
}

function emptyToNull(value?: string): string | null {
  return value?.trim() ? value.trim() : null;
}

export async function uploadDocumentAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail("Selecione um arquivo para envio.");
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return fail("Arquivo excede o limite de 25 MB.");
  }

  if (
    !ALLOWED_DOCUMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
    )
  ) {
    return fail("Tipo de arquivo não permitido.");
  }

  const parsed = documentMetaSchema.safeParse({
    title: formData.get("title") || file.name,
    description: formData.get("description") || undefined,
    category: formData.get("category") || "outro",
    visibility: formData.get("visibility") || "interno",
    processId: formData.get("processId") || undefined,
    contractId: formData.get("contractId") || undefined,
    eventId: formData.get("eventId") || undefined,
    financialEntryId: formData.get("financialEntryId") || undefined,
    officeId: formData.get("officeId") || undefined,
    tags: formData.get("tags") || undefined,
  });

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageDocuments(profile.role)) {
    return fail("Sem permissão para enviar documentos.");
  }

  const safeName = sanitizeFileName(file.name) || "arquivo";
  const year = new Date().getFullYear();
  const filePath = `${profile.organization_id}/${year}/${crypto.randomUUID()}-${safeName}`;

  try {
    const supabase = await createClient();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(DOCUMENTS_BUCKET)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return fail("Falha no upload do arquivo.");
    }

    const { data, error } = await supabase
      .from("documents")
      .insert({
        organization_id: profile.organization_id,
        title: parsed.data.title,
        description: emptyToNull(parsed.data.description),
        category: parsed.data.category,
        visibility: parsed.data.visibility,
        file_name: file.name,
        file_path: filePath,
        mime_type: file.type,
        file_size: file.size,
        process_id: emptyToNull(parsed.data.processId),
        contract_id: emptyToNull(parsed.data.contractId),
        event_id: emptyToNull(parsed.data.eventId),
        financial_entry_id: emptyToNull(parsed.data.financialEntryId),
        office_id: emptyToNull(parsed.data.officeId),
        tags: parseTags(parsed.data.tags),
        uploaded_by: profile.id,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      await supabase.storage.from(DOCUMENTS_BUCKET).remove([filePath]);
      return fail("Não foi possível registrar o documento.");
    }

    revalidatePath("/documentos");
    if (parsed.data.processId) {
      revalidatePath(`/processos/${parsed.data.processId}`);
    }
    if (parsed.data.contractId) {
      revalidatePath(`/contratos/${parsed.data.contractId}`);
    }

    return ok({ id: data.id }, "Documento enviado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao enviar documento."));
  }
}

export async function updateDocumentAction(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = updateDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageDocuments(profile.role)) {
    return fail("Sem permissão para editar documentos.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("documents")
      .update({
        title: parsed.data.title,
        description: emptyToNull(parsed.data.description),
        category: parsed.data.category,
        visibility: parsed.data.visibility,
        process_id: emptyToNull(parsed.data.processId),
        contract_id: emptyToNull(parsed.data.contractId),
        event_id: emptyToNull(parsed.data.eventId),
        financial_entry_id: emptyToNull(parsed.data.financialEntryId),
        office_id: emptyToNull(parsed.data.officeId),
        tags: parseTags(parsed.data.tags),
        updated_by: profile.id,
      })
      .eq("id", id)
      .is("deleted_at", null)
      .select("id, process_id, contract_id")
      .single();

    if (error || !data) {
      return fail("Não foi possível atualizar o documento.");
    }

    revalidatePath("/documentos");
    revalidatePath(`/documentos/${id}`);
    if (data.process_id) revalidatePath(`/processos/${data.process_id}`);
    if (data.contract_id) revalidatePath(`/contratos/${data.contract_id}`);

    return ok({ id: data.id }, "Documento atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar documento."));
  }
}

export async function deleteDocumentAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile || !canDeleteDocuments(profile.role)) {
    return fail("Sem permissão para excluir documentos.");
  }

  try {
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("documents")
      .select("id, file_path, process_id, contract_id")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (fetchError || !existing) {
      return fail("Documento não encontrado.");
    }

    const { error } = await supabase
      .from("documents")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", id);

    if (error) {
      return fail("Não foi possível excluir o documento.");
    }

    // Soft delete no metadata; arquivo permanece no storage para auditoria.
    revalidatePath("/documentos");
    if (existing.process_id) {
      revalidatePath(`/processos/${existing.process_id}`);
    }
    if (existing.contract_id) {
      revalidatePath(`/contratos/${existing.contract_id}`);
    }

    return ok({ id }, "Documento excluído.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir documento."));
  }
}

export async function getDocumentDownloadUrlAction(
  id: string
): Promise<ActionResult<{ url: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("documents")
      .select("file_path")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (error || !data) {
      return fail("Documento não encontrado.");
    }

    const { data: signed, error: signedError } = await supabase.storage
      .from(DOCUMENTS_BUCKET)
      .createSignedUrl(data.file_path, 60 * 10);

    if (signedError || !signed?.signedUrl) {
      return fail("Não foi possível gerar o link de download.");
    }

    return ok({ url: signed.signedUrl });
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao gerar URL assinada."));
  }
}
