import { describe, expect, it } from "vitest";
import { parseContractText } from "@/modules/contracts/utils/parse-contract-text";

const SAMPLE = `
CONTRATO DE PRESTAÇÃO DE SERVIÇOS ADVOCATÍCIOS
I – DAS PARTES CONTRATANTES
DIMENSÃO DISTRIBUIDORA DE MEDICAMENTOS LTDA, pessoa jurídica de
direito privado, inscrita no CNPJ sob o Nº 02.956.130/0002-09, sediada na Avenida
Industrial Gil Martins, Nº 1181, Bairro Pio XII, CEP: 64.019-825 Teresina – PI e
JADYEL SILVA ALENCAR, brasileiro, empresário, portador do RG nº 2.086.469
SSP/PI e CPF nº 647.545.703-59, residente e domiciliado na Avenida Senador Área
Leão, nº 2.570, apto 503, São Cristóvão, CEP 64.049-110, Teresina – PI, doravante
denominados simplesmente CONTRATANTES, e SANTOS RIBEIRO,
SOCIEDADE DE ADVOGADOS, pessoa jurídica de direito privado, inscrito no CNPJ
sob onº 12.049.731/0001-00, sediada na Rua Deputado João Carvalho, n º 5184, Bairro
Santa Isabel, Teresina-PI, neste ato representado por GEORGE DOS SANTOS
RIBEIRO, brasileiro, solteiro, advogado, OAB 5692-B, doravante denominado
simplesmente CONTRATADO, ambas em conjunto denominadas PARTES.
II – OBJETO DO CONTRATO
O presente contrato tem por objeto a prestação, ao CONTRATANTE, em
caráter exclusivo, dos serviços advocatícios: protocolo de Ação Anulatória com o fito
de desconstituir o valor lançado de ofício por meio do Auto de Infração nº: 11237-
720.027/2021-06 em face de Jadyel Silva Alencar e consultoria jurídica dos débitos da
empresa Dimensão Distribuidora de Medicamentos LTDA.
III – LIBERDADE DE AÇÃO NA EXECUÇÃO DOS SERVIÇOS
Os serviços ora contratados serão prestados pelo CONTRATADO.
VI – HONORÁRIOS E PAGAMENTO
a) O valor equivalente a R$ 60.000,00 (sessenta mil reais), parcelado em 3 vezes,
sendo a primeira no ato da assinatura do contrato, a segunda com 30 dias e a terceira
com 60 dias.
b) O valor equivalente à aplicação do percentual de 3 % (três por cento) incidente
sobre os benefícios econômicos auferidos.
VII – EXCLUSIVIDADE
O contrato ora celebrado não importará em exclusividade.
IX – PRAZO
O presente contrato terá a duração de 01 (um) ano. Findo o prazo sem
manifestação, o contrato se renova automaticamente por tempo indeterminado.
Teresina – Piauí, 25 de agosto de 2023.
`;

describe("parseContractText", () => {
  it("extrai honorários híbridos, partes, objeto e datas do contrato sample", () => {
    const draft = parseContractText(SAMPLE, {
      fileName:
        "CONTRATO - JADIEL SILVA ALENCAR - DIMENSÃO DISTRIBUIDORA DE MEDICAMENTOS LTDA.pdf",
    });

    expect(draft.feeModel).toBe("hibrido");
    expect(draft.contractType).toBe("hibrido");
    expect(draft.fixedValue).toBe("60.000,00");
    expect(draft.successFeePercentage).toBe("3");
    expect(draft.signedAt).toBe("2023-08-25");
    expect(draft.startsAt).toBe("2023-08-25");
    expect(draft.endsAt).toBe("2024-08-25");
    expect(draft.autoRenew).toBe(true);
    expect(draft.legalArea).toBe("Tributário");
    expect(draft.status).toBe("ativo");
    expect(draft.object).toMatch(/Auto de Infração/i);
    expect(draft.parties.contractors.join(" ")).toMatch(/DIMENS/i);
    expect(draft.parties.contractors.join(" ")).toMatch(/JADYEL|JADIEL/i);
    expect(draft.parties.contracted ?? "").toMatch(/SANTOS RIBEIRO/i);
    expect(draft.parties.contractedCnpj ?? "").toMatch(/12\.049\.731\/0001-00/);
    expect(draft.parties.contractedCity ?? "").toMatch(/Teresina/i);
    expect(draft.parties.contractedState).toBe("PI");
    expect(draft.parties.contractedAddress ?? "").toMatch(/João Carvalho|Joao Carvalho/i);
    expect(draft.parties.contractedContact ?? "").toMatch(/GEORGE/i);
    expect(draft.contractNumber).toMatch(/^CTR-2023-/);
    expect(draft.title).toMatch(/JADIEL|DIMENS/i);
    expect(draft.title.length).toBeLessThan(120);
  });

  it("marca percentual de êxito quando só há êxito", () => {
    const draft = parseContractText(`
      CONTRATO DE ÊXITO
      VI – HONORÁRIOS E PAGAMENTO
      percentual de 20% sobre o benefício econômico.
      VII – OUTRAS
    `);

    expect(draft.feeModel).toBe("percentual_exito");
    expect(draft.successFeePercentage).toBe("20");
    expect(draft.fixedValue).toBe("");
  });
});
