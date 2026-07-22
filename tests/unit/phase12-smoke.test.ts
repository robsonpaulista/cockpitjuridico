import { describe, expect, it } from "vitest";
import { APP_CONFIG } from "@/config/app";
import { PROVIDER_CATALOG } from "@/modules/integrations/types";
import { REPORT_SECTION_LABELS } from "@/modules/reports/types";
import { canManageIntegrations } from "@/lib/permissions/roles";

describe("phase 12 smoke", () => {
  it("mantém identidade do app", () => {
    expect(APP_CONFIG.name).toBe("Legal Cockpit");
    expect(APP_CONFIG.shortName).toBe("Legal");
  });

  it("expõe catálogo de integrações", () => {
    expect(PROVIDER_CATALOG.map((p) => p.provider)).toEqual(
      expect.arrayContaining(["gmail", "email_api", "datajud", "webhook"])
    );
  });

  it("tem seções de relatório", () => {
    expect(Object.keys(REPORT_SECTION_LABELS)).toContain("resumo");
    expect(Object.keys(REPORT_SECTION_LABELS)).toContain("financeiro");
  });

  it("restringe gestão de integrações ao superadmin", () => {
    expect(canManageIntegrations("superadmin")).toBe(true);
    expect(canManageIntegrations("admin_juridico")).toBe(false);
  });
});
