import "server-only";
import { normalizeProcessNumber } from "@/lib/formatting/process";
import { resolveDatajudAlias } from "@/modules/integrations/utils/datajud-alias";

const DEFAULT_BASE_URL = "https://api-publica.datajud.cnj.jus.br";

export type DatajudMovement = {
  externalId: string;
  title: string;
  description: string | null;
  movementDate: string;
  movementType: string | null;
  codigo: number | null;
};

export type DatajudProcessResult = {
  processNumber: string;
  tribunalAlias: string;
  className: string | null;
  subject: string | null;
  courtDivision: string | null;
  filingDate: string | null;
  claimValue: number | null;
  movements: DatajudMovement[];
  rawId: string | null;
};

export { resolveDatajudAlias };

function normalizeBaseUrl(apiUrl?: string | null): string {
  const base = (apiUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  if (base.includes("api.datajud.cnj.jus.br") && !base.includes("api-publica")) {
    return DEFAULT_BASE_URL;
  }
  return base;
}

function parseMovementDate(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    return new Date().toISOString();
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString();
  }
  return date.toISOString();
}

type DatajudHitSource = {
  id?: string;
  numeroProcesso?: string;
  tribunal?: string;
  dataAjuizamento?: string;
  classe?: { nome?: string; codigo?: number };
  assuntos?: Array<{ nome?: string }>;
  orgaoJulgador?: { nome?: string };
  valorAcao?: number;
  movimentos?: Array<{
    codigo?: number;
    nome?: string;
    dataHora?: string;
    complementoTabelado?: Array<{ nome?: string; descricao?: string }>;
  }>;
};

export async function fetchDatajudProcess(options: {
  processNumber: string;
  apiKey: string;
  apiUrl?: string | null;
}): Promise<DatajudProcessResult | null> {
  const digits = normalizeProcessNumber(options.processNumber);
  if (digits.length !== 20) {
    throw new Error("Número CNJ inválido para consulta DataJud.");
  }

  const alias = resolveDatajudAlias(digits);
  if (!alias) {
    throw new Error(
      "Não foi possível identificar o tribunal do número CNJ para o DataJud."
    );
  }

  const baseUrl = normalizeBaseUrl(options.apiUrl);
  const endpoint = `${baseUrl}/${alias}/_search`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `APIKey ${options.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      size: 1,
      query: {
        match: {
          numeroProcesso: digits,
        },
      },
    }),
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error("API Key do DataJud inválida ou sem permissão.");
  }

  if (!response.ok) {
    throw new Error(
      `DataJud retornou HTTP ${response.status} ao consultar ${alias}.`
    );
  }

  const payload = (await response.json()) as {
    hits?: { hits?: Array<{ _id?: string; _source?: DatajudHitSource }> };
  };

  const hit = payload.hits?.hits?.[0];
  const source = hit?._source;
  if (!source) {
    return null;
  }

  const movements: DatajudMovement[] = (source.movimentos ?? [])
    .map((movement, index) => {
      const codigo = movement.codigo ?? null;
      const title = (movement.nome || `Movimento ${codigo ?? index + 1}`).trim();
      const movementDate = parseMovementDate(movement.dataHora);
      const complement = (movement.complementoTabelado ?? [])
        .map((item) => item.descricao || item.nome)
        .filter(Boolean)
        .join("; ");

      const externalId = [
        "datajud",
        alias,
        digits,
        String(codigo ?? "x"),
        movementDate,
        String(index),
      ].join(":");

      return {
        externalId,
        title: title.slice(0, 240),
        description: complement || null,
        movementDate,
        movementType: codigo != null ? String(codigo) : null,
        codigo,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.movementDate).getTime() - new Date(a.movementDate).getTime()
    );

  const subject =
    source.assuntos?.map((item) => item.nome).filter(Boolean).join("; ") ||
    null;

  return {
    processNumber: digits,
    tribunalAlias: alias,
    className: source.classe?.nome ?? null,
    subject,
    courtDivision: source.orgaoJulgador?.nome ?? null,
    filingDate: source.dataAjuizamento
      ? parseMovementDate(source.dataAjuizamento).slice(0, 10)
      : null,
    claimValue:
      typeof source.valorAcao === "number" && Number.isFinite(source.valorAcao)
        ? source.valorAcao
        : null,
    movements,
    rawId: hit?._id ?? source.id ?? null,
  };
}
