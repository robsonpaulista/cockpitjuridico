import { describe, expect, it } from "vitest";
import { parseProcessListText } from "@/modules/processes/utils/parse-process-list-text";

const TJ_SAMPLE = `
0811824-10.2023.8.18.0140 4ª Vara dos Feitos da Fazenda Pública da Comarca de Teresina ESTADO DO PIAUI x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME protocolada a inicial, CITADA (SEM MANIFESTAÇÃO) e sem bloqueios sem habilitação
0825724-60.2023.8.18.0140 4ª Vara dos Feitos da Fazenda Pública da Comarca de Teresina ESTADO DO PIAUI x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME protocolada a inicial, aguardando citação da executada e sem bloqueios sem habilitação
0839743-71.2023.8.18.0140 4ª Vara dos Feitos da Fazenda Pública da Comarca de Teresina ESTADO DO PIAUI x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME protocolada a inicial, aguardando citação da executada e sem bloqueios sem habilitação
0846376-35.2022.8.18.0140 4ª Vara dos Feitos da Fazenda Pública da Comarca de Teresina ESTADO DO PIAUI x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME Protocolada a inicial, aguardando manifestação e sem bloqueios
`;

const TRF_SAMPLE = `
1033817-66.2021.4.01.4000 4ª Vara Federal de Execução Fiscal da SJPI Procuradoria da Fazenda Nacional x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME Parte ré : requereu a extinção do processo CAIO IATAM PADUA DE ALMEIDA SANTOS - CPF: 017.843.933-98 (ADVOGADO)
1024019-13.2023.4.01.4000 4ª Vara Federal de Execução Fiscal da SJPI Procuradoria da Fazenda Nacional x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME protocolada a inicial, aguardando manifestação e sem bloqueios sem habilitação
1030823-94.2023.4.01.4000 4ª Vara Federal de Execução Fiscal da SJPI Procuradoria da Fazenda Nacional x DIMENSAO DISTRIBUIDORA DE MEDICAMENTOS EIRELI - ME protocolada a inicial, aguardando manifestação e sem bloqueios sem habilitação
`;

describe("parseProcessListText", () => {
  it("detecta vários processos do TJ", () => {
    const draft = parseProcessListText(TJ_SAMPLE, {
      fileName: "TJ - Vs. 01 (1).pdf",
    });

    expect(draft.processes).toHaveLength(4);
    expect(draft.processes[0]?.processNumber).toBe("0811824-10.2023.8.18.0140");
    expect(draft.processes[0]?.court).toBe("TJPI");
    expect(draft.processes[0]?.plaintiff).toMatch(/ESTADO DO PIAUI/i);
    expect(draft.processes[0]?.defendant).toMatch(/DIMENSAO/i);
    expect(draft.processes.every((item) => item.selected)).toBe(true);
  });

  it("detecta vários processos do TRF", () => {
    const draft = parseProcessListText(TRF_SAMPLE, {
      fileName: "TRF 01 - Vs. 10 (1).pdf",
    });

    expect(draft.processes).toHaveLength(3);
    expect(draft.processes[0]?.court).toBe("TRF1");
    expect(draft.processes[0]?.plaintiff).toMatch(/Procuradoria/i);
    expect(draft.processes[0]?.lawyerName).toMatch(/CAIO/i);
    expect(draft.processes[1]?.lawyerName).toBeNull();
  });
});
