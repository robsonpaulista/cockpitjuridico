export type UserRole =
  | "superadmin"
  | "admin_juridico"
  | "gestor_juridico"
  | "operador_juridico"
  | "financeiro"
  | "escritorio_externo"
  | "advogado_externo"
  | "leitura";

export type UserStatus = "active" | "invited" | "blocked" | "inactive";

export type Profile = {
  id: string;
  organization_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  office_id: string | null;
  lawyer_id: string | null;
  status: UserStatus;
  last_access_at: string | null;
  created_at: string;
  updated_at: string;
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  superadmin: "Superadministrador",
  admin_juridico: "Administrador jurídico",
  gestor_juridico: "Gestor jurídico",
  operador_juridico: "Operador jurídico",
  financeiro: "Financeiro",
  escritorio_externo: "Escritório externo",
  advogado_externo: "Advogado externo",
  leitura: "Usuário de leitura",
};
