import { describe, expect, it } from "vitest";
import { findMatchingOffice } from "@/modules/contracts/utils/match-office";

describe("findMatchingOffice", () => {
  const offices = [
    {
      id: "1",
      legal_name: "Santos Ribeiro Sociedade de Advogados",
      trade_name: "Santos Ribeiro",
      cnpj: "12049731000100",
    },
    {
      id: "2",
      legal_name: "Outro Escritório LTDA",
      trade_name: null,
      cnpj: "00000000000000",
    },
  ];

  it("vincula por CNPJ", () => {
    const match = findMatchingOffice(offices, {
      name: "Qualquer",
      cnpj: "12.049.731/0001-00",
    });
    expect(match?.id).toBe("1");
  });

  it("vincula por nome aproximado", () => {
    const match = findMatchingOffice(offices, {
      name: "SANTOS RIBEIRO, SOCIEDADE DE ADVOGADOS",
      cnpj: null,
    });
    expect(match?.id).toBe("1");
  });
});
