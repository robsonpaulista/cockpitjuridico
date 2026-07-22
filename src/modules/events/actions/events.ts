"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  completeEventSchema,
  eventSchema,
} from "@/modules/events/schemas/event";
import { toIsoDateTime } from "@/modules/events/utils/mappers";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

function canManageEvents(role: string): boolean {
  return [
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
    "escritorio_externo",
  ].includes(role);
}

export async function createEventAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageEvents(profile.role)) {
    return fail("Sem permissão para criar prazos.");
  }

  try {
    const supabase = await createClient();
    const startAt = toIsoDateTime(parsed.data.startAt, parsed.data.allDay);
    const endAt = parsed.data.endAt
      ? toIsoDateTime(parsed.data.endAt, parsed.data.allDay)
      : null;

    const { data, error } = await supabase
      .from("legal_events")
      .insert({
        organization_id: profile.organization_id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        event_type: parsed.data.eventType,
        start_at: startAt,
        end_at: endAt,
        all_day: parsed.data.allDay ?? false,
        priority: parsed.data.priority,
        status: parsed.data.status ?? "pendente",
        process_id: parsed.data.processId || null,
        office_id: parsed.data.officeId || profile.office_id || null,
        lawyer_id: parsed.data.lawyerId || null,
        internal_responsible_id:
          parsed.data.internalResponsibleId || profile.id,
        location: parsed.data.location || null,
        meeting_url: parsed.data.meetingUrl || null,
        reminder_settings: parsed.data.reminders ?? [7, 1, 0],
        created_by: profile.id,
        updated_by: profile.id,
      })
      .select("id")
      .single();

    if (error || !data) {
      return fail("Não foi possível criar o evento.");
    }

    revalidatePath("/agenda");
    revalidatePath("/dashboard");
    if (parsed.data.processId) {
      revalidatePath(`/processos/${parsed.data.processId}`);
    }

    return ok({ id: data.id }, "Prazo/evento cadastrado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao cadastrar evento."));
  }
}

export async function updateEventAction(
  id: string,
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageEvents(profile.role)) {
    return fail("Sem permissão para editar prazos.");
  }

  try {
    const supabase = await createClient();
    const startAt = toIsoDateTime(parsed.data.startAt, parsed.data.allDay);
    const endAt = parsed.data.endAt
      ? toIsoDateTime(parsed.data.endAt, parsed.data.allDay)
      : null;

    const { error } = await supabase
      .from("legal_events")
      .update({
        title: parsed.data.title,
        description: parsed.data.description || null,
        event_type: parsed.data.eventType,
        start_at: startAt,
        end_at: endAt,
        all_day: parsed.data.allDay ?? false,
        priority: parsed.data.priority,
        status: parsed.data.status ?? "pendente",
        process_id: parsed.data.processId || null,
        office_id: parsed.data.officeId || null,
        lawyer_id: parsed.data.lawyerId || null,
        internal_responsible_id: parsed.data.internalResponsibleId || null,
        location: parsed.data.location || null,
        meeting_url: parsed.data.meetingUrl || null,
        reminder_settings: parsed.data.reminders ?? [7, 1, 0],
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .is("deleted_at", null);

    if (error) {
      return fail("Não foi possível atualizar o evento.");
    }

    revalidatePath("/agenda");
    revalidatePath(`/agenda/${id}`);
    revalidatePath("/dashboard");
    return ok(undefined, "Evento atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar evento."));
  }
}

export async function completeEventAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = completeEventSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile || !canManageEvents(profile.role)) {
    return fail("Sem permissão para concluir prazos.");
  }

  try {
    const supabase = await createClient();
    const { data: event, error: fetchError } = await supabase
      .from("legal_events")
      .select("id, process_id, status")
      .eq("id", parsed.data.eventId)
      .is("deleted_at", null)
      .maybeSingle();

    if (fetchError || !event) {
      return fail("Evento não encontrado.");
    }

    if (event.status === "concluido") {
      return fail("Este prazo já está concluído.");
    }

    const { error } = await supabase
      .from("legal_events")
      .update({
        status: "concluido",
        completed_at: new Date().toISOString(),
        completion_notes: parsed.data.completionNotes || null,
        completed_by: profile.id,
        updated_by: profile.id,
      })
      .eq("id", parsed.data.eventId)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível concluir o prazo.");
    }

    await supabase.from("audit_logs").insert({
      organization_id: profile.organization_id,
      user_id: profile.id,
      action: "event.complete",
      entity_type: "legal_event",
      entity_id: parsed.data.eventId,
      new_data: {
        completion_notes: parsed.data.completionNotes || null,
        completed_at: new Date().toISOString(),
      },
    });

    revalidatePath("/agenda");
    revalidatePath("/dashboard");
    if (event.process_id) {
      revalidatePath(`/processos/${event.process_id}`);
    }

    return ok(undefined, "Prazo concluído.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao concluir prazo."));
  }
}

export async function softDeleteEventAction(
  id: string
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (
    !profile ||
    !["superadmin", "admin_juridico", "gestor_juridico"].includes(profile.role)
  ) {
    return fail("Sem permissão para excluir prazos.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("legal_events")
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: profile.id,
      })
      .eq("id", id)
      .eq("organization_id", profile.organization_id);

    if (error) {
      return fail("Não foi possível excluir o evento.");
    }

    revalidatePath("/agenda");
    revalidatePath("/dashboard");
    return ok(undefined, "Evento removido.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao excluir evento."));
  }
}
