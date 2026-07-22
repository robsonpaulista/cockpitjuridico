import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Informe um e-mail válido"),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
});

export const recoverPasswordSchema = z.object({
  email: z.email("Informe um e-mail válido"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
    confirmPassword: z.string().min(8, "Confirme a senha"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export const inviteUserSchema = z.object({
  fullName: z.string().min(2, "Informe o nome completo"),
  email: z.email("Informe um e-mail válido"),
  role: z.enum([
    "superadmin",
    "admin_juridico",
    "gestor_juridico",
    "operador_juridico",
    "financeiro",
    "escritorio_externo",
    "advogado_externo",
    "leitura",
  ]),
  phone: z.string().optional(),
});

export const updateUserStatusSchema = z.object({
  userId: z.uuid("Usuário inválido"),
  status: z.enum(["active", "invited", "blocked", "inactive"]),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, "Informe o nome completo"),
  phone: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RecoverPasswordInput = z.infer<typeof recoverPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
