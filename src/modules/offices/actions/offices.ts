"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { normalizeDocument } from "@/lib/formatting/process";
import {
  normalizeOabNumber,
  normalizeOabState,
} from "@/lib/formatting/documents";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { isLegalAdmin } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { officeSchema, lawyerSchema } from "@/modules/offices/schemas/office";
import { parseAreas } from "@/modules/offices/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

export async function createOfficeAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = officeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !isLegalAdmin(profile.role)) {
    return fail("Sem permissão para cadastrar escritórios.");
  }

  try {
    const supabase = await createClient();
    const cnpj = parsed.data.cnpj
      ? normalizeDocument(parsed.data.cnpj)
      : null;

    const { data, error } = await supabase
      .from("offices")
      .insert({
        organization_id: profile.organization_id,
        legal_name: parsed.data.legalName,
        trade_name: parsed.data.tradeName || null,
        cnpj: cnpj || null,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        whatsapp: parsed.data.whatsapp || null,
        website: parsed.data.website || null,
        address: parsed.data.address || null,
        city: parsed.data.city || null,
        state: parsed.data.state || null,
        zip_code: parsed.data.zipCode
          ? normalizeDocument(parsed.data.zipCode)
          : null,
        contact_name: parsed.data.contactName || null,
        areas: parseAreas(parsed.data.areas),
        status: parsed.data.status,
        relationship_started_at: parsed.data.relationshipStartedAt || null,
        notes: parsed.data.notes || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("offices_org_cnpj")
          ? "Já existe um escritório com este CNPJ."
          : "Não foi possível cadastrar o escritório."
      );
    }

    revalidatePath("/escritorios");
    return ok({ id: data.id }, "Escritório cadastrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar escritório."));
  }
}

export async function updateOfficeAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = officeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !isLegalAdmin(profile.role)) {
    return fail("Sem permissão para editar escritórios.");
  }

  try {
    const supabase = await createClient();
    const cnpj = parsed.data.cnpj
      ? normalizeDocument(parsed.data.cnpj)
      : null;

    const { error } = await supabase
      .from("offices")
      .update({
        legal_name: parsed.data.legalName,
        trade_name: parsed.data.tradeName || null,
        cnpj: cnpj || null,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        whatsapp: parsed.data.whatsapp || null,
        website: parsed.data.website || null,
        address: parsed.data.address || null,
        city: parsed.data.city || null,
        state: parsed.data.state || null,
        zip_code: parsed.data.zipCode
          ? normalizeDocument(parsed.data.zipCode)
          : null,
        contact_name: parsed.data.contactName || null,
        areas: parseAreas(parsed.data.areas),
        status: parsed.data.status,
        relationship_started_at: parsed.data.relationshipStartedAt || null,
        notes: parsed.data.notes || null,
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível atualizar o escritório.");
    }

    revalidatePath("/escritorios");
    revalidatePath(`/escritorios/${id}`);
    return ok(undefined, "Escritório atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar escritório."));
  }
}

export async function softDeleteOfficeAction(
  id: string
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile || !isLegalAdmin(profile.role)) {
    return fail("Sem permissão para excluir escritórios.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("offices")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível excluir o escritório.");
    }

    revalidatePath("/escritorios");
    return ok(undefined, "Escritório removido.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir escritório."));
  }
}

export async function createLawyerAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = lawyerSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (
    !profile ||
    !(isLegalAdmin(profile.role) || profile.role === "gestor_juridico")
  ) {
    return fail("Sem permissão para cadastrar advogados.");
  }

  try {
    const supabase = await createClient();
    const oabNumber = parsed.data.oabNumber
      ? normalizeOabNumber(parsed.data.oabNumber)
      : null;
    const oabState = parsed.data.oabState
      ? normalizeOabState(parsed.data.oabState)
      : null;

    const { data, error } = await supabase
      .from("lawyers")
      .insert({
        organization_id: profile.organization_id,
        office_id: parsed.data.officeId || null,
        full_name: parsed.data.fullName,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        whatsapp: parsed.data.whatsapp || null,
        oab_number: oabNumber || null,
        oab_state: oabState || null,
        lawyer_type: parsed.data.lawyerType,
        areas: parseAreas(parsed.data.areas),
        status: parsed.data.status,
        notes: parsed.data.notes || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("lawyers_org_oab")
          ? "Já existe um advogado com esta OAB."
          : "Não foi possível cadastrar o advogado."
      );
    }

    revalidatePath("/advogados");
    return ok({ id: data.id }, "Advogado cadastrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar advogado."));
  }
}

export async function updateLawyerAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = lawyerSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (
    !profile ||
    !(
      isLegalAdmin(profile.role) ||
      profile.role === "gestor_juridico" ||
      profile.role === "escritorio_externo"
    )
  ) {
    return fail("Sem permissão para editar advogados.");
  }

  try {
    const supabase = await createClient();
    const oabNumber = parsed.data.oabNumber
      ? normalizeOabNumber(parsed.data.oabNumber)
      : null;
    const oabState = parsed.data.oabState
      ? normalizeOabState(parsed.data.oabState)
      : null;

    let query = supabase
      .from("lawyers")
      .update({
        office_id: parsed.data.officeId || null,
        full_name: parsed.data.fullName,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        whatsapp: parsed.data.whatsapp || null,
        oab_number: oabNumber || null,
        oab_state: oabState || null,
        lawyer_type: parsed.data.lawyerType,
        areas: parseAreas(parsed.data.areas),
        status: parsed.data.status,
        notes: parsed.data.notes || null,
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (profile.role === "escritorio_externo" && profile.office_id) {
      query = query.eq("office_id", profile.office_id);
    }

    const { error } = await query;

    if (error) {
      return fail("Não foi possível atualizar o advogado.");
    }

    revalidatePath("/advogados");
    revalidatePath(`/advogados/${id}`);
    return ok(undefined, "Advogado atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar advogado."));
  }
}

export async function softDeleteLawyerAction(
  id: string
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (
    !profile ||
    !(isLegalAdmin(profile.role) || profile.role === "gestor_juridico")
  ) {
    return fail("Sem permissão para excluir advogados.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("lawyers")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível excluir o advogado.");
    }

    revalidatePath("/advogados");
    return ok(undefined, "Advogado removido.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir advogado."));
  }
}
