"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { notificationPreferencesSchema } from "@/modules/notifications/schemas/notification";

function notConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

export async function markNotificationReadAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", profile.id)
      .is("read_at", null);

    if (error) {
      return fail("Não foi possível marcar como lida.");
    }

    revalidatePath("/notificacoes");
    return ok({ id }, "Notificação lida.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar notificação."));
  }
}

export async function markAllNotificationsReadAction(): Promise<
  ActionResult<{ count: number }>
> {
  if (!hasSupabaseConfig()) return notConfigured();

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", profile.id)
      .is("read_at", null)
      .select("id");

    if (error) {
      return fail("Não foi possível marcar todas como lidas.");
    }

    revalidatePath("/notificacoes");
    return ok({ count: data?.length ?? 0 }, "Todas marcadas como lidas.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar notificações."));
  }
}

export async function updateNotificationPreferencesAction(
  input: unknown
): Promise<ActionResult<{ userId: string }>> {
  if (!hasSupabaseConfig()) return notConfigured();

  const parsed = notificationPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const profile = await getCurrentProfile();
  if (!profile) return fail("Sessão inválida.");

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("notification_preferences").upsert(
      {
        user_id: profile.id,
        organization_id: profile.organization_id,
        in_app_enabled: parsed.data.inAppEnabled,
        email_enabled: parsed.data.emailEnabled,
        prazo_vencido: parsed.data.prazoVencido,
        prazo_proximo: parsed.data.prazoProximo,
        contrato_vencendo: parsed.data.contratoVencendo,
        pagamento_vencido: parsed.data.pagamentoVencido,
        documento_novo: parsed.data.documentoNovo,
        sistema: parsed.data.sistema,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      return fail("Não foi possível salvar as preferências.");
    }

    revalidatePath("/configuracoes");
    revalidatePath("/notificacoes");
    return ok({ userId: profile.id }, "Preferências salvas.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao salvar preferências."));
  }
}
