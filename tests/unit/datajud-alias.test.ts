import { describe, expect, it } from "vitest";
import { resolveDatajudAlias } from "@/modules/integrations/utils/datajud-alias";

describe("resolveDatajudAlias", () => {
  it("resolve TJPI", () => {
    expect(resolveDatajudAlias("0811824-10.2023.8.18.0140")).toBe(
      "api_publica_tjpi"
    );
  });

  it("resolve TRF1", () => {
    expect(resolveDatajudAlias("1033817-66.2021.4.01.4000")).toBe(
      "api_publica_trf1"
    );
  });

  it("retorna null para número inválido", () => {
    expect(resolveDatajudAlias("123")).toBeNull();
  });
});
