"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { isLegalAdmin } from "@/lib/permissions/roles";
import {
  amendmentSchema,
  closeContractSchema,
  contractSchema,
  deleteContractSchema,
  linkProcessSchema,
  obligationSchema,
} from "@/modules/contracts/schemas/contract";
import {
  parseMoney,
  parseOptionalInt,
} from "@/modules/contracts/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

function canManageContracts(role: string): boolean {
  return ["superadmin", "admin_juridico", "gestor_juridico"].includes(role);
}

export async function createContractAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = contractSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageContracts(profile.role)) {
    return fail("Sem permissão para cadastrar contratos.");
  }

  if (
    ["encerrado", "rescindido", "cancelado"].includes(parsed.data.status) &&
    !parsed.data.closureReason?.trim()
  ) {
    return fail("Informe o motivo do encerramento.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("contracts")
      .insert({
        organization_id: profile.organization_id,
        contract_number: parsed.data.contractNumber,
        title: parsed.data.title,
        contract_type: parsed.data.contractType,
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        object: parsed.data.object || null,
        scope: parsed.data.scope || null,
        legal_area: parsed.data.legalArea || null,
        signed_at: parsed.data.signedAt || null,
        starts_at: parsed.data.startsAt || null,
        ends_at: parsed.data.endsAt || null,
        notice_period_days: parseOptionalInt(parsed.data.noticePeriodDays),
        auto_renew: parsed.data.autoRenew ?? false,
        decision_deadline: parsed.data.decisionDeadline || null,
        status: parsed.data.status,
        fee_model: parsed.data.feeModel,
        fixed_value: parseMoney(parsed.data.fixedValue),
        monthly_value: parseMoney(parsed.data.monthlyValue),
        hourly_value: parseMoney(parsed.data.hourlyValue),
        success_fee_percentage: parseMoney(parsed.data.successFeePercentage),
        financial_limit: parseMoney(parsed.data.financialLimit),
        estimated_total_value: parseMoney(parsed.data.estimatedTotalValue),
        cost_center: parsed.data.costCenter || null,
        legal_responsible_id: parsed.data.legalResponsibleId,
        contract_manager_id: parsed.data.contractManagerId || profile.id,
        payment_terms: parsed.data.paymentTerms || null,
        relevant_clauses: parsed.data.relevantClauses || null,
        confidentiality: parsed.data.confidentiality,
        notes: parsed.data.notes || null,
        closure_reason: parsed.data.closureReason || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("contracts_org_number")
          ? "Já existe um contrato com este número."
          : "Não foi possível cadastrar o contrato."
      );
    }

    revalidatePath("/contratos");
    revalidatePath("/dashboard");
    return ok({ id: data.id }, "Contrato cadastrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar contrato."));
  }
}

export async function updateContractAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = contractSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageContracts(profile.role)) {
    return fail("Sem permissão para editar contratos.");
  }

  if (
    ["encerrado", "rescindido", "cancelado"].includes(parsed.data.status) &&
    !parsed.data.closureReason?.trim()
  ) {
    return fail("Informe o motivo do encerramento.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("contracts")
      .update({
        contract_number: parsed.data.contractNumber,
        title: parsed.data.title,
        contract_type: parsed.data.contractType,
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        object: parsed.data.object || null,
        scope: parsed.data.scope || null,
        legal_area: parsed.data.legalArea || null,
        signed_at: parsed.data.signedAt || null,
        starts_at: parsed.data.startsAt || null,
        ends_at: parsed.data.endsAt || null,
        notice_period_days: parseOptionalInt(parsed.data.noticePeriodDays),
        auto_renew: parsed.data.autoRenew ?? false,
        decision_deadline: parsed.data.decisionDeadline || null,
        status: parsed.data.status,
        fee_model: parsed.data.feeModel,
        fixed_value: parseMoney(parsed.data.fixedValue),
        monthly_value: parseMoney(parsed.data.monthlyValue),
        hourly_value: parseMoney(parsed.data.hourlyValue),
        success_fee_percentage: parseMoney(parsed.data.successFeePercentage),
        financial_limit: parseMoney(parsed.data.financialLimit),
        estimated_total_value: parseMoney(parsed.data.estimatedTotalValue),
        cost_center: parsed.data.costCenter || null,
        legal_responsible_id: parsed.data.legalResponsibleId,
        contract_manager_id: parsed.data.contractManagerId || null,
        payment_terms: parsed.data.paymentTerms || null,
        relevant_clauses: parsed.data.relevantClauses || null,
        confidentiality: parsed.data.confidentiality,
        notes: parsed.data.notes || null,
        closure_reason: parsed.data.closureReason || null,
        closed_at: ["encerrado", "rescindido", "cancelado"].includes(
          parsed.data.status
        )
          ? new Date().toISOString()
          : null,
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível atualizar o contrato.");
    }

    revalidatePath("/contratos");
    revalidatePath(`/contratos/${id}`);
    revalidatePath("/dashboard");
    return ok(undefined, "Contrato atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar contrato."));
  }
}

export async function closeContractAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = closeContractSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageContracts(profile.role)) {
    return fail("Sem permissão para encerrar contratos.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("contracts")
      .update({
        status: "encerrado",
        closed_at: new Date().toISOString(),
        closure_reason: parsed.data.closureReason,
        updated_by: profile.id,
      })
      .eq("id", parsed.data.contractId)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível encerrar o contrato.");
    }

    revalidatePath("/contratos");
    revalidatePath(`/contratos/${parsed.data.contractId}`);
    return ok(undefined, "Contrato encerrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao encerrar contrato."));
  }
}

export async function deleteContractAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = deleteContractSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !isLegalAdmin(profile.role)) {
    return fail("Somente administradores podem excluir contratos.");
  }

  try {
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("contracts")
      .select(
        "id, contract_number, title, status, fee_model, office_id, lawyer_id, fixed_value, monthly_value, estimated_total_value, success_fee_percentage, starts_at, ends_at, signed_at, legal_responsible_id, notes"
      )
      .eq("id", parsed.data.contractId)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null)
      .maybeSingle();

    if (fetchError || !existing) {
      return fail("Contrato não encontrado.");
    }

    const deletedAt = new Date().toISOString();
    const { error } = await supabase
      .from("contracts")
      .update({
        deleted_at: deletedAt,
        updated_by: profile.id,
      })
      .eq("id", parsed.data.contractId)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível excluir o contrato.");
    }

    let auditSaved = true;
    try {
      const auditClient =
        env.supabaseServiceRoleKey != null && env.supabaseServiceRoleKey !== ""
          ? createAdminClient()
          : supabase;

      const { error: auditError } = await auditClient.from("audit_logs").insert({
        organization_id: profile.organization_id,
        user_id: profile.id,
        action: "contract.delete",
        entity_type: "contract",
        entity_id: existing.id,
        old_data: {
          ...existing,
          deletion_reason: parsed.data.reason,
        },
        new_data: {
          deleted_at: deletedAt,
          deleted_by: profile.id,
          deletion_reason: parsed.data.reason,
        },
      });

      if (auditError) {
        auditSaved = false;
      }
    } catch {
      auditSaved = false;
    }

    revalidatePath("/contratos");
    revalidatePath("/auditoria");
    revalidatePath(`/contratos/${parsed.data.contractId}`);
    return ok(
      undefined,
      auditSaved
        ? "Contrato excluído."
        : "Contrato excluído, mas o log de auditoria não foi gravado."
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir contrato."));
  }
}

export async function createAmendmentAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = amendmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageContracts(profile.role)) {
    return fail("Sem permissão para registrar aditivos.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("contract_amendments")
      .insert({
        organization_id: profile.organization_id,
        contract_id: parsed.data.contractId,
        amendment_number: parsed.data.amendmentNumber,
        amendment_type: parsed.data.amendmentType,
        description: parsed.data.description,
        signed_at: parsed.data.signedAt || null,
        effective_at: parsed.data.effectiveAt || null,
        new_end_date: parsed.data.newEndDate || null,
        value_change: parseMoney(parsed.data.valueChange),
        new_success_fee_percentage: parseMoney(
          parsed.data.newSuccessFeePercentage
        ),
        new_scope: parsed.data.newScope || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("contract_amendments_number")
          ? "Já existe um aditivo com este número."
          : "Não foi possível registrar o aditivo."
      );
    }

    // Aplica nova data de término sem sobrescrever histórico (aditivo permanece)
    if (parsed.data.newEndDate) {
      await supabase
        .from("contracts")
        .update({
          ends_at: parsed.data.newEndDate,
          updated_by: profile.id,
        })
        .eq("id", parsed.data.contractId);
    }

    revalidatePath(`/contratos/${parsed.data.contractId}`);
    return ok({ id: data.id }, "Aditivo registrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao registrar aditivo."));
  }
}

export async function createObligationAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = obligationSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("contract_obligations")
      .insert({
        organization_id: profile.organization_id,
        contract_id: parsed.data.contractId,
        title: parsed.data.title,
        description: parsed.data.description || null,
        due_at: parsed.data.dueAt || null,
        recurrence: parsed.data.recurrence || null,
        responsible_id: profile.id,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível cadastrar a obrigação.");
    }

    revalidatePath(`/contratos/${parsed.data.contractId}`);
    return ok({ id: data.id }, "Obrigação cadastrada.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar obrigação."));
  }
}

export async function linkProcessToContractAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = linkProcessSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageContracts(profile.role)) {
    return fail("Sem permissão para vincular processos.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("process_contracts")
      .insert({
        organization_id: profile.organization_id,
        contract_id: parsed.data.contractId,
        process_id: parsed.data.processId,
        notes: parsed.data.notes || null,
        created_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail(
        error?.message?.includes("unique")
          ? "Este processo já está vinculado ao contrato."
          : "Não foi possível vincular o processo."
      );
    }

    revalidatePath(`/contratos/${parsed.data.contractId}`);
    revalidatePath(`/processos/${parsed.data.processId}`);
    return ok({ id: data.id }, "Processo vinculado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao vincular processo."));
  }
}
