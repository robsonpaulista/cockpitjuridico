"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import {
  formatCnjProcessNumber,
  normalizeDocument,
  normalizeProcessNumber,
} from "@/lib/formatting/process";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  movementSchema,
  partySchema,
  processSchema,
} from "@/modules/processes/schemas/process";
import { parseMoney } from "@/modules/processes/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

function canWriteProcesses(role: string): boolean {
  return [
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
  ].includes(role);
}

export async function createProcessAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = processSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canWriteProcesses(profile.role)) {
    return fail("Sem permissão para cadastrar processos.");
  }

  try {
    const normalized = parsed.data.processNumber
      ? normalizeProcessNumber(parsed.data.processNumber)
      : null;
    const formatted =
      normalized && normalized.length === 20
        ? formatCnjProcessNumber(normalized)
        : parsed.data.processNumber || null;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("legal_processes")
      .insert({
        organization_id: profile.organization_id,
        title: parsed.data.title,
        process_number: formatted,
        normalized_process_number: normalized || null,
        internal_code: parsed.data.internalCode || null,
        description: parsed.data.description || null,
        process_type: parsed.data.processType || null,
        legal_area: parsed.data.legalArea || null,
        process_class: parsed.data.processClass || null,
        subject: parsed.data.subject || null,
        court: parsed.data.court || null,
        court_level: parsed.data.courtLevel || null,
        jurisdiction: parsed.data.jurisdiction || null,
        court_division: parsed.data.courtDivision || null,
        state: parsed.data.state || null,
        distribution_date: parsed.data.distributionDate || null,
        received_at: parsed.data.receivedAt || null,
        status: parsed.data.status,
        current_stage: parsed.data.currentStage || null,
        priority: parsed.data.priority,
        confidentiality: parsed.data.confidentiality,
        risk_level: parsed.data.riskLevel,
        loss_probability: parsed.data.lossProbability || null,
        claim_value: parseMoney(parsed.data.claimValue),
        estimated_loss: parseMoney(parsed.data.estimatedLoss),
        provision_value: parseMoney(parsed.data.provisionValue),
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        internal_responsible_id:
          parsed.data.internalResponsibleId || profile.id,
        cost_center: parsed.data.costCenter || null,
        requesting_department: parsed.data.requestingDepartment || null,
        notes: parsed.data.notes || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("legal_processes_org_normalized")
          ? "Já existe um processo com este número."
          : "Não foi possível cadastrar o processo."
      );
    }

    await supabase.from("process_movements").insert({
      organization_id: profile.organization_id,
      process_id: data.id,
      title: "Processo criado",
      description: "Registro inicial do processo no Legal Cockpit.",
      movement_type: "criacao",
      source: "sistema",
      created_by: profile.id,
    });

    revalidatePath("/processos");
    return ok({ id: data.id }, "Processo cadastrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar processo."));
  }
}

export async function updateProcessAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = processSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canWriteProcesses(profile.role)) {
    return fail("Sem permissão para editar processos.");
  }

  try {
    const normalized = parsed.data.processNumber
      ? normalizeProcessNumber(parsed.data.processNumber)
      : null;
    const formatted =
      normalized && normalized.length === 20
        ? formatCnjProcessNumber(normalized)
        : parsed.data.processNumber || null;

    const supabase = await createClient();
    const { error } = await supabase
      .from("legal_processes")
      .update({
        title: parsed.data.title,
        process_number: formatted,
        normalized_process_number: normalized || null,
        internal_code: parsed.data.internalCode || null,
        description: parsed.data.description || null,
        process_type: parsed.data.processType || null,
        legal_area: parsed.data.legalArea || null,
        process_class: parsed.data.processClass || null,
        subject: parsed.data.subject || null,
        court: parsed.data.court || null,
        court_level: parsed.data.courtLevel || null,
        jurisdiction: parsed.data.jurisdiction || null,
        court_division: parsed.data.courtDivision || null,
        state: parsed.data.state || null,
        distribution_date: parsed.data.distributionDate || null,
        received_at: parsed.data.receivedAt || null,
        status: parsed.data.status,
        current_stage: parsed.data.currentStage || null,
        priority: parsed.data.priority,
        confidentiality: parsed.data.confidentiality,
        risk_level: parsed.data.riskLevel,
        loss_probability: parsed.data.lossProbability || null,
        claim_value: parseMoney(parsed.data.claimValue),
        estimated_loss: parseMoney(parsed.data.estimatedLoss),
        provision_value: parseMoney(parsed.data.provisionValue),
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        internal_responsible_id: parsed.data.internalResponsibleId || null,
        cost_center: parsed.data.costCenter || null,
        requesting_department: parsed.data.requestingDepartment || null,
        notes: parsed.data.notes || null,
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível atualizar o processo.");
    }

    revalidatePath("/processos");
    revalidatePath(`/processos/${id}`);
    return ok(undefined, "Processo atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar processo."));
  }
}

export async function createPartyAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = partySchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("process_parties")
      .insert({
        organization_id: profile.organization_id,
        process_id: parsed.data.processId,
        party_type: parsed.data.partyType,
        person_type: parsed.data.personType,
        name: parsed.data.name,
        cpf_cnpj: parsed.data.cpfCnpj
          ? normalizeDocument(parsed.data.cpfCnpj)
          : null,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        representative_name: parsed.data.representativeName || null,
        notes: parsed.data.notes || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível adicionar a parte.");
    }

    revalidatePath(`/processos/${parsed.data.processId}`);
    return ok({ id: data.id }, "Parte adicionada.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao adicionar parte."));
  }
}

export async function createMovementAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = movementSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("process_movements")
      .insert({
        organization_id: profile.organization_id,
        process_id: parsed.data.processId,
        title: parsed.data.title,
        description: parsed.data.description || null,
        movement_type: parsed.data.movementType || "manual",
        movement_date: parsed.data.movementDate
          ? new Date(parsed.data.movementDate).toISOString()
          : new Date().toISOString(),
        source: "manual",
        is_relevant: parsed.data.isRelevant ?? false,
        creates_deadline: parsed.data.createsDeadline ?? false,
        created_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível registrar a movimentação.");
    }

    revalidatePath(`/processos/${parsed.data.processId}`);
    return ok({ id: data.id }, "Movimentação registrada.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao registrar movimentação."));
  }
}
