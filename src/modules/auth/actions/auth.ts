"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, hasSupabaseConfig } from "@/lib/env";
import { fail, getErrorMessage, ok, type ActionResult } from "@/lib/errors/action-result";
import {
  canInviteRole,
  canManageUsers,
  isActiveStatus,
} from "@/lib/permissions/roles";
import {
  inviteUserSchema,
  loginSchema,
  recoverPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  updateUserStatusSchema,
} from "@/modules/auth/schemas/auth";
import { getCurrentProfile, touchLastAccess } from "@/modules/auth/queries/profiles";
import type { UserRole } from "@/types/auth";

function supabaseNotConfigured(): ActionResult<never> {
  return fail(
    "Supabase ainda não está configurado. Preencha as variáveis em .env.local."
  );
}

export async function loginAction(
  input: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return fail("E-mail ou senha inválidos.");
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .is("deleted_at", null)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      return fail("Perfil não encontrado. Solicite um novo convite.");
    }

    if (profile.status === "blocked" || profile.status === "inactive") {
      await supabase.auth.signOut();
      return fail("Usuário bloqueado ou inativo. Contate o administrador.");
    }

    if (profile.status === "invited") {
      await supabase
        .from("profiles")
        .update({ status: "active" })
        .eq("id", data.user.id);
    }

    await touchLastAccess(data.user.id);
    revalidatePath("/", "layout");

    return ok({ redirectTo: "/dashboard" }, "Login realizado com sucesso.");
  } catch (error) {
    return fail(getErrorMessage(error, "Não foi possível entrar."));
  }
}

export async function logoutAction(): Promise<void> {
  if (!hasSupabaseConfig()) {
    redirect("/login");
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function recoverPasswordAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = recoverPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "E-mail inválido");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: `${env.appUrl}/redefinir-senha`,
      }
    );

    if (error) {
      return fail("Não foi possível enviar o e-mail de recuperação.");
    }

    return ok(
      undefined,
      "Se o e-mail existir, enviaremos as instruções de recuperação."
    );
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao solicitar recuperação."));
  }
}

export async function resetPasswordAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Senha inválida");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return fail("Não foi possível redefinir a senha. O link pode ter expirado.");
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await supabase
        .from("profiles")
        .update({ status: "active" })
        .eq("id", user.id)
        .eq("status", "invited");
    }

    return ok(undefined, "Senha atualizada com sucesso.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao redefinir a senha."));
  }
}

export async function inviteUserAction(
  input: unknown
): Promise<ActionResult<{ userId: string }>> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = inviteUserSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const currentProfile = await getCurrentProfile();
  if (!currentProfile || !isActiveStatus(currentProfile.status)) {
    return fail("Sessão inválida.");
  }

  if (!canManageUsers(currentProfile.role)) {
    return fail("Você não tem permissão para convidar usuários.");
  }

  if (!canInviteRole(currentProfile.role, parsed.data.role as UserRole)) {
    return fail("Você não pode convidar este perfil.");
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      parsed.data.email,
      {
        redirectTo: `${env.appUrl}/convite`,
        data: {
          organization_id: currentProfile.organization_id,
          full_name: parsed.data.fullName,
          role: parsed.data.role,
          status: "invited",
          invited_by: currentProfile.id,
          phone: parsed.data.phone ?? null,
        },
      }
    );

    if (error || !data.user) {
      return fail(
        error?.message?.includes("already been registered")
          ? "Este e-mail já está cadastrado."
          : "Não foi possível enviar o convite."
      );
    }

    if (parsed.data.phone) {
      await admin
        .from("profiles")
        .update({ phone: parsed.data.phone })
        .eq("id", data.user.id);
    }

    revalidatePath("/usuarios");
    return ok({ userId: data.user.id }, "Convite enviado com sucesso.");
  } catch (error) {
    return fail(
      getErrorMessage(
        error,
        "Falha ao convidar usuário. Verifique SUPABASE_SERVICE_ROLE_KEY."
      )
    );
  }
}

export async function updateUserStatusAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = updateUserStatusSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const currentProfile = await getCurrentProfile();
  if (!currentProfile || !canManageUsers(currentProfile.role)) {
    return fail("Você não tem permissão para alterar status de usuários.");
  }

  if (parsed.data.userId === currentProfile.id) {
    return fail("Você não pode alterar o próprio status nesta tela.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        status: parsed.data.status,
        updated_by: currentProfile.id,
      })
      .eq("id", parsed.data.userId)
      .eq("organization_id", currentProfile.organization_id);

    if (error) {
      return fail("Não foi possível atualizar o status.");
    }

    // Sessões de usuários bloqueados/inativos são rejeitadas no proxy.
    revalidatePath("/usuarios");
    return ok(undefined, "Status atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar status."));
  }
}

export async function updateOwnProfileAction(
  input: unknown
): Promise<ActionResult> {
  if (!hasSupabaseConfig()) {
    return supabaseNotConfigured();
  }

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Dados inválidos");
  }

  const currentProfile = await getCurrentProfile();
  if (!currentProfile) {
    return fail("Sessão inválida.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.fullName,
        phone: parsed.data.phone || null,
        updated_by: currentProfile.id,
      })
      .eq("id", currentProfile.id);

    if (error) {
      return fail("Não foi possível atualizar o perfil.");
    }

    revalidatePath("/", "layout");
    return ok(undefined, "Perfil atualizado.");
  } catch (error) {
    return fail(getErrorMessage(error, "Falha ao atualizar perfil."));
  }
}
