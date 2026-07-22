import { describe, expect, it } from "vitest";
import { extractText } from "unpdf";
import { toReportPdf } from "@/modules/reports/utils/to-simple-pdf";

describe("toReportPdf", () => {
  it("gera PDF tabular profissional com título e registros", async () => {
    const pdf = toReportPdf({
      title: "Jurídico — Legal Cockpit",
      subtitle: "Gerado em 22/07/2026 10:02",
      sectionLabel: "Jurídico",
      filtersSummary: "Todos os registros",
      matrix: [
        ["Número", "Título", "Status", "Risco", "Área"],
        [
          "1030823-94.2023.4.01.4000",
          "DIMENSAO x TRF1",
          "Ativo",
          "Crítico",
          "Tributário",
        ],
        [
          "0801234-12.2024.8.18.0001",
          "Processo exemplo",
          "Aguardando decisão",
          "Médio",
          "Tributário",
        ],
      ],
    });

    expect(pdf.byteLength).toBeGreaterThan(1000);
    const header = Buffer.from(pdf.slice(0, 8)).toString("latin1");
    expect(header.startsWith("%PDF")).toBe(true);

    const { text } = await extractText(pdf);
    const joined = Array.isArray(text) ? text.join("\n") : String(text);
    expect(joined).toMatch(/Legal Cockpit/i);
    expect(joined).toMatch(/Jur/i);
    expect(joined).toMatch(/1030823/);
    expect(joined).toMatch(/Ativo/);
    expect(joined).toMatch(/documento interno/);
  });
});
