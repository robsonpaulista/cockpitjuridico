import { describe, expect, it } from "vitest";
import {
  formatCnjProcessNumber,
  normalizeDocument,
  normalizeProcessNumber,
} from "@/lib/formatting/process";

describe("normalizeProcessNumber", () => {
  it("remove pontuação e espaços", () => {
    expect(normalizeProcessNumber("0001234-56.2024.8.26.0100")).toBe(
      "00012345620248260100"
    );
  });
});

describe("formatCnjProcessNumber", () => {
  it("formata número CNJ válido", () => {
    expect(formatCnjProcessNumber("00012345620248260100")).toBe(
      "0001234-56.2024.8.26.0100"
    );
  });

  it("retorna null para tamanho inválido", () => {
    expect(formatCnjProcessNumber("123")).toBeNull();
  });
});

describe("normalizeDocument", () => {
  it("normaliza CPF/CNPJ", () => {
    expect(normalizeDocument("12.345.678/0001-90")).toBe("12345678000190");
  });
});
