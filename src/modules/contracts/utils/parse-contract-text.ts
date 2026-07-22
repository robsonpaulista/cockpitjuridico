import type { ContractType } from "@/modules/contracts/types";
import type { ContractStatus, FeeModel } from "@/types/contract";

export type ContractImportDraft = {
  contractNumber: string;
  title: string;
  contractType: ContractType;
  status: ContractStatus;
  feeModel: FeeModel;
  object: string;
  scope: string;
  legalArea: string;
  signedAt: string;
  startsAt: string;
  endsAt: string;
  autoRenew: boolean;
  fixedValue: string;
  monthlyValue: string;
  estimatedTotalValue: string;
  successFeePercentage: string;
  notes: string;
  officeId: string;
  parties: {
    contractors: string[];
    contracted: string | null;
    contractedCnpj: string | null;
    contractedCity: string | null;
    contractedState: string | null;
    contractedAddress: string | null;
    contractedZip: string | null;
    contractedContact: string | null;
  };
  resolvedOffice: {
    id: string;
    legal_name: string;
    trade_name: string | null;
    created: boolean;
  } | null;
  warnings: string[];
  highlights: Array<{ label: string; value: string }>;
};

const MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  março: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function cleanText(value: string): string {
  return value
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

function sectionBetween(
  text: string,
  start: RegExp,
  end: RegExp
): string | null {
  const startMatch = start.exec(text);
  if (!startMatch) return null;
  const from = startMatch.index + startMatch[0].length;
  const rest = text.slice(from);
  const endMatch = end.exec(rest);
  const chunk = endMatch ? rest.slice(0, endMatch.index) : rest;
  return normalizeWhitespace(chunk);
}

function parseBrazilianMoney(raw: string): string | null {
  const match = raw.match(/R\$\s*([\d.]+,\d{2})/i);
  if (!match?.[1]) return null;
  return match[1];
}

function parsePortugueseDate(text: string): string | null {
  const match = text.match(
    /(\d{1,2})\s+de\s+([a-zçãé]+)\s+de\s+(\d{4})/i
  );
  if (!match) return null;
  const day = Number(match[1]);
  const month = MONTHS[match[2].toLowerCase()];
  const year = Number(match[3]);
  if (!month || !day || !year) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addYears(isoDate: string, years: number): string {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setFullYear(date.getFullYear() + years);
  return date.toISOString().slice(0, 10);
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .toUpperCase();
}

function extractCnpjNear(block: string): string | null {
  const match = block.match(
    /CNPJ[\s\S]{0,40}?(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/i
  );
  return match?.[1] ?? null;
}

function extractCityState(block: string): {
  city: string | null;
  state: string | null;
} {
  const compact = block.match(
    /([A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç]{3,40})\s*[–-]\s*([A-Z]{2})\b/
  );
  if (compact) {
    return {
      city: normalizeWhitespace(compact[1]),
      state: compact[2].toUpperCase(),
    };
  }

  const joined = block.match(
    /([A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç]{3,40})\s*[-–]\s*([A-Z]{2})\b/i
  );
  if (joined) {
    return {
      city: normalizeWhitespace(joined[1]),
      state: joined[2].toUpperCase(),
    };
  }

  return { city: null, state: null };
}

function extractAddress(block: string): string | null {
  const match = block.match(
    /sediada na\s+([\s\S]{10,180}?)(?:,\s*neste ato|\.\s*neste ato|,\s*doravante)/i
  );
  if (!match?.[1]) return null;
  return normalizeWhitespace(match[1]);
}

function extractZip(block: string): string | null {
  const match = block.match(/CEP[:\s]*(\d{2}\.?\d{3}-?\d{3})/i);
  return match?.[1] ?? null;
}

function extractContact(block: string): string | null {
  const match = block.match(
    /representado por\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç\s.]{5,90}?),\s*brasileir/i
  );
  return match?.[1] ? normalizeWhitespace(match[1]) : null;
}

function extractParties(text: string): {
  contractors: string[];
  contracted: string | null;
  contractedCnpj: string | null;
  contractedCity: string | null;
  contractedState: string | null;
  contractedAddress: string | null;
  contractedZip: string | null;
  contractedContact: string | null;
} {
  const partiesBlock =
    sectionBetween(
      text,
      /I\s*[–-]\s*DAS PARTES CONTRATANTES/i,
      /II\s*[–-]\s*OBJETO/i
    ) ?? text.slice(0, 2500);

  const contractedMatch = partiesBlock.match(
    /,\s*e\s+((?:(?!pessoa jurídica)[\s\S]){5,200}?),\s*pessoa jurídica([\s\S]*?)denominado\s+simplesmente\s+CONTRATADO/i
  );

  const contracted =
    contractedMatch?.[1] != null
      ? normalizeWhitespace(contractedMatch[1].replace(/,\s*$/, ""))
      : null;

  const contractedDetails = contractedMatch?.[2] ?? "";
  const contractedCnpj = extractCnpjNear(contractedDetails);
  const { city: contractedCity, state: contractedState } =
    extractCityState(contractedDetails);
  const contractedAddress = extractAddress(contractedDetails);
  const contractedZip = extractZip(contractedDetails);
  const contractedContact = extractContact(contractedDetails);

  const contractorsBlock = contractedMatch
    ? partiesBlock.slice(0, contractedMatch.index)
    : partiesBlock;

  const contractors: string[] = [];
  const companyMatch = contractorsBlock.match(
    /([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9\s\.&-]{4,}LTDA\.?)/i
  );
  if (companyMatch?.[1]) {
    contractors.push(normalizeWhitespace(companyMatch[1]));
  }

  const personMatch = contractorsBlock.match(
    /\be\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç\s]{5,80}),\s*brasileir/i
  );
  if (personMatch?.[1]) {
    contractors.push(normalizeWhitespace(personMatch[1]));
  }

  if (contractors.length === 0) {
    const fallbackNames = contractorsBlock.match(
      /([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç\s]{8,60})\s*,\s*(?:pessoa jurídica|brasileir)/g
    );
    if (fallbackNames) {
      for (const item of fallbackNames) {
        const name = item.replace(/,\s*(?:pessoa jurídica|brasileir).*$/i, "");
        contractors.push(normalizeWhitespace(name));
      }
    }
  }

  return {
    contractors: [...new Set(contractors)],
    contracted,
    contractedCnpj,
    contractedCity,
    contractedState,
    contractedAddress,
    contractedZip,
    contractedContact,
  };
}

function inferFeeModel(input: {
  fixedValue: string | null;
  monthlyValue: string | null;
  successFeePercentage: string | null;
}): FeeModel {
  const hasFixed = Boolean(input.fixedValue);
  const hasMonthly = Boolean(input.monthlyValue);
  const hasSuccess = Boolean(input.successFeePercentage);

  if ((hasFixed || hasMonthly) && hasSuccess) return "hibrido";
  if (hasSuccess) return "percentual_exito";
  if (hasMonthly) return "mensalidade";
  if (hasFixed) return "valor_fixo";
  return "valor_fixo";
}

function inferContractType(
  text: string,
  feeModel: FeeModel
): ContractType {
  if (feeModel === "hibrido") return "hibrido";
  if (feeModel === "percentual_exito") return "exito";
  if (/assessoria\s+mensal|mensalidade/i.test(text)) return "assessoria_mensal";
  if (/consultoria/i.test(text)) return "consultoria";
  if (/a[cç][aã]o|processo|auto de infra[cç][aã]o/i.test(text)) {
    return "atuacao_por_processo";
  }
  if (/sociedade de advogados|escrit[oó]rio/i.test(text)) return "escritorio";
  if (/advogado individual|OAB/i.test(text)) return "advogado_individual";
  return "outro";
}

function inferLegalArea(text: string): string {
  if (/auto de infra[cç][aã]o|tribut|fiscal|d[eé]bito/i.test(text)) {
    return "Tributário";
  }
  if (/trabalh/i.test(text)) return "Trabalhista";
  if (/c[ií]vel|civil/i.test(text)) return "Cível";
  if (/penal|crime/i.test(text)) return "Penal";
  return "";
}

function titleFromFileName(fileName?: string): string | null {
  if (!fileName) return null;
  const base = fileName.replace(/\.pdf$/i, "").trim();
  if (!base) return null;
  return base.replace(/^CONTRATO\s*[-–]\s*/i, "Contrato — ");
}

function contractNumberFromParts(
  fileName: string | undefined,
  parties: string[],
  signedAt: string
): string {
  const year = signedAt
    ? signedAt.slice(0, 4)
    : String(new Date().getFullYear());
  const partySlug = parties[0] ? slugify(parties[0]).slice(0, 18) : "IMPORT";
  const fileHint = fileName
    ? slugify(fileName.replace(/\.pdf$/i, "")).slice(0, 12)
    : "";
  return `CTR-${year}-${fileHint || partySlug}`;
}

export function parseContractText(
  rawText: string,
  options?: { fileName?: string }
): ContractImportDraft {
  const text = cleanText(rawText);
  const warnings: string[] = [];
  const highlights: Array<{ label: string; value: string }> = [];

  const parties = extractParties(text);
  const object =
    sectionBetween(
      text,
      /II\s*[–-]\s*OBJETO DO CONTRATO/i,
      /III\s*[–-]/i
    ) ?? "";

  const honorarios =
    sectionBetween(
      text,
      /VI\s*[–-]\s*HONOR[AÁ]RIOS/i,
      /VII\s*[–-]/i
    ) ?? text;

  const fixedValue = parseBrazilianMoney(honorarios);
  const monthlyMatch = honorarios.match(
    /mensalidade[^\dR$]{0,40}R\$\s*([\d.]+,\d{2})/i
  );
  const monthlyValue = monthlyMatch?.[1] ?? null;

  const successMatch = honorarios.match(
    /percentual\s+de\s+(\d+(?:[.,]\d+)?)\s*%/i
  );
  const successFeePercentage = successMatch?.[1]?.replace(",", ".") ?? null;

  const feeModel = inferFeeModel({
    fixedValue,
    monthlyValue,
    successFeePercentage,
  });
  const contractType = inferContractType(text, feeModel);
  const legalArea = inferLegalArea(text);

  const signedAt =
    parsePortugueseDate(text) ??
    (text.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? "");

  let startsAt = signedAt;
  let endsAt = "";
  const durationMatch = text.match(
    /dura[cç][aã]o\s+de\s+(\d+)\s*\([^)]+\)\s*ano/i
  );
  if (startsAt && durationMatch?.[1]) {
    endsAt = addYears(startsAt, Number(durationMatch[1]));
  }

  const autoRenew = /renova\s+automaticamente/i.test(text);

  const shortTitle =
    titleFromFileName(options?.fileName) ??
    (parties.contractors.length > 0
      ? `Contrato — ${parties.contractors.join(" / ")}`
      : "Contrato importado");

  const title =
    parties.contracted && !titleFromFileName(options?.fileName)
      ? `${shortTitle} (${parties.contracted})`
      : shortTitle;

  const contractNumber = contractNumberFromParts(
    options?.fileName,
    parties.contractors,
    signedAt
  );

  if (!object) warnings.push("Não foi possível extrair o objeto com certeza.");
  if (!fixedValue && !monthlyValue && !successFeePercentage) {
    warnings.push("Valores de honorários não identificados automaticamente.");
  }
  if (!signedAt) warnings.push("Data de assinatura não identificada.");
  if (parties.contractors.length === 0) {
    warnings.push("Partes contratantes não identificadas.");
  }
  if (!parties.contracted) {
    warnings.push("Escritório/contratado não identificado no PDF.");
  }

  if (parties.contractors.length) {
    highlights.push({
      label: "Contratantes",
      value: parties.contractors.join("; "),
    });
  }
  if (parties.contracted) {
    highlights.push({ label: "Escritório (contratado)", value: parties.contracted });
  }
  if (parties.contractedCnpj) {
    highlights.push({ label: "CNPJ escritório", value: parties.contractedCnpj });
  }
  if (fixedValue) highlights.push({ label: "Valor fixo", value: `R$ ${fixedValue}` });
  if (successFeePercentage) {
    highlights.push({ label: "% êxito", value: `${successFeePercentage}%` });
  }
  if (signedAt) highlights.push({ label: "Assinatura", value: signedAt });

  const notesParts = [
    options?.fileName ? `Importado do PDF: ${options.fileName}` : null,
    parties.contractors.length
      ? `Contratantes: ${parties.contractors.join("; ")}`
      : null,
    parties.contracted ? `Escritório/contratado: ${parties.contracted}` : null,
    parties.contractedCnpj ? `CNPJ escritório: ${parties.contractedCnpj}` : null,
    fixedValue && /parcelado em\s+(\d+)\s+vezes/i.test(honorarios)
      ? `Pagamento: parcelado em ${honorarios.match(/parcelado em\s+(\d+)\s+vezes/i)?.[1]} vezes.`
      : null,
  ].filter(Boolean);

  return {
    contractNumber,
    title: title.slice(0, 200),
    contractType,
    status: signedAt ? "ativo" : "rascunho",
    feeModel,
    object: object.slice(0, 4000),
    scope: object.slice(0, 4000),
    legalArea,
    signedAt,
    startsAt,
    endsAt,
    autoRenew,
    fixedValue: fixedValue ?? "",
    monthlyValue: monthlyValue ?? "",
    estimatedTotalValue: fixedValue ?? "",
    successFeePercentage: successFeePercentage ?? "",
    notes: notesParts.join("\n"),
    officeId: "",
    parties,
    resolvedOffice: null,
    warnings,
    highlights,
  };
}
