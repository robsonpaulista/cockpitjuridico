import { describe, expect, it } from "vitest";
import {
  canAccessFinancial,
  canAccessReports,
  canInviteRole,
  canManageUsers,
  getInvitableRoles,
  isLegalAdmin,
} from "@/lib/permissions/roles";

describe("permissions", () => {
  it("permite admin jurídico gerenciar usuários", () => {
    expect(canManageUsers("admin_juridico")).toBe(true);
    expect(canManageUsers("operador_juridico")).toBe(false);
  });

  it("impede admin jurídico de convidar superadmin", () => {
    expect(canInviteRole("admin_juridico", "superadmin")).toBe(false);
    expect(canInviteRole("superadmin", "superadmin")).toBe(true);
  });

  it("lista papéis convidáveis por ator", () => {
    expect(getInvitableRoles("operador_juridico")).toEqual([]);
    expect(getInvitableRoles("admin_juridico")).not.toContain("superadmin");
    expect(isLegalAdmin("gestor_juridico")).toBe(false);
  });

  it("restringe relatórios e financeiro", () => {
    expect(canAccessReports("gestor_juridico")).toBe(true);
    expect(canAccessReports("operador_juridico")).toBe(false);
    expect(canAccessFinancial("financeiro")).toBe(true);
  });
});
