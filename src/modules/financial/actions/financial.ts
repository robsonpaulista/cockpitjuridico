"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { canAccessFinancial } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  approveEntrySchema,
  financialEntrySchema,
  markPaidSchema,
} from "@/modules/financial/schemas/financial";
import { parseMoney } from "@/modules/financial/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

export async function createFinancialEntryAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = financialEntrySchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canAccessFinancial(profile.role)) {
    return fail("Sem permissão para lançamentos financeiros.");
  }

  const amount = parseMoney(parsed.data.amount);
  if (amount === null || amount <= 0) {
    return fail("Informe um valor válido.");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("financial_entries")
      .insert({
        organization_id: profile.organization_id,
        entry_type: parsed.data.entryType,
        amount,
        due_at: parsed.data.dueAt,
        competence: parsed.data.competence || null,
        status: parsed.data.status ?? "previsto",
        contract_id: parsed.data.contractId || null,
        process_id: parsed.data.processId || null,
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        invoice_number: parsed.data.invoiceNumber || null,
        payment_method: parsed.data.paymentMethod || null,
        cost_center: parsed.data.costCenter || null,
        notes: parsed.data.notes || null,
        paid_at: parsed.data.paidAt || null,
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível criar o lançamento.");
    }

    revalidatePath("/financeiro");
    revalidatePath("/dashboard");
    return ok({ id: data.id }, "Lançamento criado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao criar lançamento."));
  }
}

export async function updateFinancialEntryAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = financialEntrySchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canAccessFinancial(profile.role)) {
    return fail("Sem permissão para editar lançamentos.");
  }

  const amount = parseMoney(parsed.data.amount);
  if (amount === null || amount <= 0) {
    return fail("Informe um valor válido.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("financial_entries")
      .update({
        entry_type: parsed.data.entryType,
        amount,
        due_at: parsed.data.dueAt,
        competence: parsed.data.competence || null,
        status: parsed.data.status ?? "previsto",
        contract_id: parsed.data.contractId || null,
        process_id: parsed.data.processId || null,
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        invoice_number: parsed.data.invoiceNumber || null,
        payment_method: parsed.data.paymentMethod || null,
        cost_center: parsed.data.costCenter || null,
        notes: parsed.data.notes || null,
        paid_at: parsed.data.paidAt || null,
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível atualizar o lançamento.");
    }

    revalidatePath("/financeiro");
    revalidatePath(`/financeiro/${id}`);
    revalidatePath("/dashboard");
    return ok(undefined, "Lançamento atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar lançamento."));
  }
}

export async function approveFinancialEntryAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = approveEntrySchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canAccessFinancial(profile.role)) {
    return fail("Sem permissão para aprovar lançamentos.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("financial_entries")
      .update({
        status: "aprovado",
        approved_by: profile.id,
        approved_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", parsed.data.entryId)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível aprovar o lançamento.");
    }

    revalidatePath("/financeiro");
    revalidatePath(`/financeiro/${parsed.data.entryId}`);
    return ok(undefined, "Lançamento aprovado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao aprovar lançamento."));
  }
}

export async function markFinancialEntryPaidAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = markPaidSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canAccessFinancial(profile.role)) {
    return fail("Sem permissão para registrar pagamentos.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("financial_entries")
      .update({
        status: "pago",
        paid_at: parsed.data.paidAt,
        payment_method: parsed.data.paymentMethod || null,
        updated_by: profile.id,
      })
      .eq("id", parsed.data.entryId)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível registrar o pagamento.");
    }

    revalidatePath("/financeiro");
    revalidatePath(`/financeiro/${parsed.data.entryId}`);
    revalidatePath("/dashboard");
    return ok(undefined, "Pagamento registrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao registrar pagamento."));
  }
}

export async function softDeleteFinancialEntryAction(
  id: string
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (
    !profile ||
    !["superadmin", "admin_juridico", "financeiro"].includes(profile.role)
  ) {
    return fail("Sem permissão para excluir lançamentos.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("financial_entries")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível excluir o lançamento.");
    }

    revalidatePath("/financeiro");
    revalidatePath("/dashboard");
    return ok(undefined, "Lançamento removido.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir lançamento."));
  }
}
