import {
  formatCnjProcessNumber,
  normalizeProcessNumber,
} from "@/lib/formatting/process";

export type ParsedProcessDraft = {
  processNumber: string;
  title: string;
  description: string;
  courtDivision: string;
  court: string;
  courtLevel: string;
  jurisdiction: string;
  state: string;
  legalArea: string;
  processType: string;
  processClass: string;
  subject: string;
  status: "ativo" | "suspenso" | "aguardando_decisao" | "novo";
  currentStage: string;
  claimValue: string;
  plaintiff: string | null;
  defendant: string | null;
  lawyerName: string | null;
  notes: string;
  selected: boolean;
};

export type ProcessListImportDraft = {
  sourceLabel: string;
  processes: ParsedProcessDraft[];
  warnings: string[];
};

const CNJ_REGEX = /\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/g;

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

function inferCourtMeta(processNumber: string): {
  court: string;
  courtLevel: string;
  jurisdiction: string;
  state: string;
} {
  const digits = normalizeProcessNumber(processNumber);
  const justice = digits[13];
  const tribunal = digits.slice(14, 16);

  if (justice === "8" && tribunal === "18") {
    return {
      court: "TJPI",
      courtLevel: "1ª instância",
      jurisdiction: "Estadual",
      state: "PI",
    };
  }

  if (justice === "4" && tribunal === "01") {
    return {
      court: "TRF1",
      courtLevel: "1ª instância",
      jurisdiction: "Federal",
      state: "PI",
    };
  }

  if (justice === "8") {
    return {
      court: `TJ-${tribunal}`,
      courtLevel: "1ª instância",
      jurisdiction: "Estadual",
      state: "",
    };
  }

  if (justice === "4") {
    return {
      court: `TRF${Number(tribunal)}`,
      courtLevel: "1ª instância",
      jurisdiction: "Federal",
      state: "",
    };
  }

  return {
    court: "",
    courtLevel: "",
    jurisdiction: "",
    state: "",
  };
}

function inferStatus(summary: string): ParsedProcessDraft["status"] {
  if (/suspens/i.test(summary)) return "suspenso";
  // Protocolada / aguardando / citada = processo em andamento (carteira ativa)
  return "ativo";
}

function extractClaimValue(chunk: string): string {
  const match = chunk.match(/VALOR DA A[CÇ][AÃ]O\s*R\$\s*([\d.]+,\d{2})/i);
  return match?.[1] ?? "";
}

function extractLawyer(chunk: string): string | null {
  if (/sem habilitação/i.test(chunk)) return null;
  const match = chunk.match(
    /([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-ZÁÉÍÓÚÂÊÔÃÕÇa-záéíóúâêôãõç\s.]{8,80}?)\s*-\s*CPF:/i
  );
  return match?.[1] ? normalizeWhitespace(match[1]) : null;
}

function parsePartiesAndCourt(body: string): {
  courtDivision: string;
  plaintiff: string | null;
  defendant: string | null;
  summary: string;
} {
  const xIndex = body.search(/\sx\s/i);
  if (xIndex < 0) {
    return {
      courtDivision: "",
      plaintiff: null,
      defendant: null,
      summary: normalizeWhitespace(body),
    };
  }

  const left = normalizeWhitespace(body.slice(0, xIndex));
  const right = normalizeWhitespace(body.slice(xIndex + 3));

  const plaintiffPatterns = [
    /^(.*?)(ESTADO DO PIAU[IÍ].*)$/i,
    /^(.*?)(Procuradoria da Fazenda Nacional.*)$/i,
    /^(.*?)(UNI[AÃ]O.*)$/i,
    /^(.*?)(FAZENDA.*)$/i,
  ];

  let courtDivision = "";
  let plaintiff = left;

  for (const pattern of plaintiffPatterns) {
    const match = left.match(pattern);
    if (match?.[1] != null && match[2]) {
      courtDivision = normalizeWhitespace(match[1]);
      plaintiff = normalizeWhitespace(match[2]);
      break;
    }
  }

  const defendantMatch = right.match(
    /^(.+?(?:LTDA|EIRELI|ME|S\/A|SA|EPP)?(?:\s*-\s*ME)?)\s+(.*)$/i
  );

  let defendant = right;
  let summary = "";
  if (defendantMatch) {
    defendant = normalizeWhitespace(defendantMatch[1]);
    summary = normalizeWhitespace(defendantMatch[2]);
  }

  // Cut summary at lawyer / valor markers
  summary = summary
    .replace(/\s*sem habilitação.*$/i, "")
    .replace(/\s*[A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-ZÁÉÍÓÚÂÊÔÃÕÇa-záéíóúâêôãõç\s.]{8,80}?\s*-\s*CPF:.*$/i, "")
    .replace(/\s*Nº DO PROCESSO.*$/i, "")
    .replace(/\s*VALOR DA A[CÇ][AÃ]O.*$/i, "")
    .replace(/\s*Nº\s+\d{10,}.*$/i, "")
    .trim();

  return {
    courtDivision,
    plaintiff,
    defendant,
    summary,
  };
}

function sourceLabelFromFileName(fileName?: string): string {
  if (!fileName) return "Lista de processos";
  if (/trf/i.test(fileName)) return "TRF";
  if (/tj/i.test(fileName)) return "TJ";
  return fileName.replace(/\.pdf$/i, "");
}

export function parseProcessListText(
  rawText: string,
  options?: { fileName?: string }
): ProcessListImportDraft {
  const text = cleanText(rawText);
  const warnings: string[] = [];
  const matches = [...text.matchAll(CNJ_REGEX)];

  if (matches.length === 0) {
    return {
      sourceLabel: sourceLabelFromFileName(options?.fileName),
      processes: [],
      warnings: ["Nenhum número CNJ encontrado no PDF."],
    };
  }

  const processes: ParsedProcessDraft[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const processNumber =
      formatCnjProcessNumber(normalizeProcessNumber(match[0])) ?? match[0];
    const normalized = normalizeProcessNumber(processNumber);

    if (seen.has(normalized)) {
      warnings.push(`Número duplicado ignorado: ${processNumber}`);
      continue;
    }
    seen.add(normalized);

    const start = (match.index ?? 0) + match[0].length;
    const end = matches[i + 1]?.index ?? text.length;
    const chunk = text.slice(start, end);
    const { courtDivision, plaintiff, defendant, summary } =
      parsePartiesAndCourt(chunk);
    const courtMeta = inferCourtMeta(processNumber);
    const claimValue = extractClaimValue(chunk);
    const lawyerName = extractLawyer(chunk);
    const status = inferStatus(summary || chunk);

    const titleParts = [
      defendant || plaintiff || "Processo",
      courtMeta.court,
    ].filter(Boolean);

    processes.push({
      processNumber,
      title: `${titleParts.join(" · ")} · ${processNumber}`,
      description: summary.slice(0, 4000),
      courtDivision,
      court: courtMeta.court,
      courtLevel: courtMeta.courtLevel,
      jurisdiction: courtMeta.jurisdiction,
      state: courtMeta.state,
      legalArea: "Tributário",
      processType: "Execução fiscal",
      processClass: "Execução Fiscal",
      subject: "Execução fiscal",
      status,
      currentStage: summary.slice(0, 180) || "Importado de lista",
      claimValue,
      plaintiff,
      defendant,
      lawyerName,
      notes: [
        options?.fileName ? `Importado do PDF: ${options.fileName}` : null,
        lawyerName ? `Advogado mencionado: ${lawyerName}` : "Sem habilitação informada",
      ]
        .filter(Boolean)
        .join("\n"),
      selected: true,
    });
  }

  if (processes.length > 1) {
    warnings.push(
      `${processes.length} processos detectados — revise a seleção antes de importar.`
    );
  }

  return {
    sourceLabel: sourceLabelFromFileName(options?.fileName),
    processes,
    warnings,
  };
}
