import { describe, expect, it } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  hasEncryptionKey,
  hashSecret,
} from "@/lib/crypto/secrets";

describe("crypto secrets", () => {
  it("tem chave de criptografia no ambiente de teste", () => {
    expect(hasEncryptionKey()).toBe(true);
  });

  it("criptografa e descriptografa round-trip", () => {
    const encrypted = encryptSecret('{"apiKey":"abc123"}');
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(decryptSecret(encrypted)).toBe('{"apiKey":"abc123"}');
  });

  it("gera hash estável", () => {
    expect(hashSecret("whsec_x")).toBe(hashSecret("whsec_x"));
  });
});
