import { describe, expect, it } from "vitest";
import {
  formatFileSize,
  parseTags,
  sanitizeFileName,
} from "@/modules/documents/utils/mappers";

describe("document mappers", () => {
  it("sanitiza nome de arquivo", () => {
    expect(sanitizeFileName("Petição Inicial (v1).pdf")).toBe(
      "Peticao-Inicial-v1-.pdf"
    );
  });

  it("parseia tags", () => {
    expect(parseTags(" urgência , contrato , ")).toEqual([
      "urgência",
      "contrato",
    ]);
  });

  it("formata tamanho", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
  });
});
