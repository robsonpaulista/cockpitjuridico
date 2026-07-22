import { describe, expect, it } from "vitest";
import {
  formatCnpj,
  formatOab,
  normalizeOabNumber,
  normalizeOabState,
} from "@/lib/formatting/documents";

describe("document formatting", () => {
  it("formata CNPJ", () => {
    expect(formatCnpj("12345678000190")).toBe("12.345.678/0001-90");
  });

  it("normaliza OAB", () => {
    expect(normalizeOabNumber("123.456")).toBe("123456");
    expect(normalizeOabState(" sp ")).toBe("SP");
    expect(formatOab("123456", "sp")).toBe("123456/SP");
  });
});
