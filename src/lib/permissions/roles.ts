import type { UserRole, UserStatus } from "@/types/auth";

const INTERNAL_ROLES: UserRole[] = [
  "superadmin",
  "admin_juridico",
  "gestor_juridico",
  "operador_juridico",
  "financeiro",
  "leitura",
];

export function isInternalUser(role: UserRole): boolean {
  return INTERNAL_ROLES.includes(role);
}

export function isLegalAdmin(role: UserRole): boolean {
  return role === "superadmin" || role === "admin_juridico";
}

export function canManageUsers(role: UserRole): boolean {
  return isLegalAdmin(role);
}

export function canViewAudit(role: UserRole): boolean {
  return isLegalAdmin(role);
}

export function canManageIntegrations(role: UserRole): boolean {
  return role === "superadmin";
}

export function canAccessFinancial(role: UserRole): boolean {
  return (
    role === "superadmin" ||
    role === "admin_juridico" ||
    role === "gestor_juridico" ||
    role === "financeiro"
  );
}

export function canAccessReports(role: UserRole): boolean {
  return canAccessFinancial(role);
}

export function isActiveStatus(status: UserStatus): boolean {
  return status === "active";
}

export function canInviteRole(actorRole: UserRole, targetRole: UserRole): boolean {
  if (!canManageUsers(actorRole)) {
    return false;
  }

  if (actorRole === "superadmin") {
    return true;
  }

  // Admin jurídico não convida superadmin
  return targetRole !== "superadmin";
}

export const INVITABLE_ROLES: UserRole[] = [
  "admin_juridico",
  "gestor_juridico",
  "operador_juridico",
  "financeiro",
  "escritorio_externo",
  "advogado_externo",
  "leitura",
];

export const SUPERADMIN_INVITABLE_ROLES: UserRole[] = [
  "superadmin",
  ...INVITABLE_ROLES,
];

export function getInvitableRoles(actorRole: UserRole): UserRole[] {
  if (actorRole === "superadmin") {
    return SUPERADMIN_INVITABLE_ROLES;
  }
  if (actorRole === "admin_juridico") {
    return INVITABLE_ROLES;
  }
  return [];
}
