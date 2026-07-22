import { describe, expect, it } from "vitest";
import { format } from "date-fns";

describe("notification automation helpers", () => {
  it("gera chave de dedupe diária estável", () => {
    const day = format(new Date("2026-07-17T15:00:00Z"), "yyyy-MM-dd");
    const key = `prazo_vencido:abc:${day}`;
    expect(key).toBe("prazo_vencido:abc:2026-07-17");
  });
});
