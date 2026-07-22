import { normalizeProcessNumber } from "@/lib/formatting/process";

/**
 * Segmento TR do CNJ (Justiça Estadual J=8) → sigla do índice DataJud.
 * Mistura códigos oficiais usados na numeração única (nem sempre IBGE).
 */
const STATE_BY_TR: Record<string, string> = {
  "05": "ba",
  "06": "ce",
  "07": "dft",
  "08": "es",
  "09": "go",
  "10": "ma",
  "11": "ro",
  "12": "ac",
  "13": "am",
  "14": "rr",
  "15": "pa",
  "16": "ap",
  "17": "to",
  "18": "pi",
  "19": "ma",
  "20": "ce",
  "21": "rn",
  "22": "pi",
  "23": "pe",
  "24": "al",
  "25": "se",
  "26": "sp",
  "27": "al",
  "28": "se",
  "29": "ba",
  "31": "mg",
  "32": "es",
  "33": "rj",
  "35": "sp",
  "41": "pr",
  "42": "sc",
  "43": "rs",
  "50": "ms",
  "51": "mt",
  "52": "go",
  "53": "dft",
};

export function resolveDatajudAlias(processNumber: string): string | null {
  const digits = normalizeProcessNumber(processNumber);
  if (digits.length !== 20) return null;

  const justice = digits[13];
  const tribunal = digits.slice(14, 16);

  if (justice === "8") {
    const uf = STATE_BY_TR[tribunal];
    if (!uf) return null;
    // DataJud usa tjdft (não tjdf)
    return `api_publica_tj${uf === "dft" ? "dft" : uf}`;
  }

  if (justice === "4") {
    const region = Number(tribunal);
    if (region >= 1 && region <= 6) {
      return `api_publica_trf${region}`;
    }
  }

  if (justice === "5") {
    const region = Number(tribunal);
    if (region >= 1 && region <= 24) {
      return `api_publica_trt${region}`;
    }
  }

  if (justice === "6") {
    const uf = STATE_BY_TR[tribunal];
    return uf ? `api_publica_tre${uf === "dft" ? "df" : uf}` : null;
  }

  if (justice === "3") return "api_publica_stj";
  if (justice === "1") return "api_publica_stf";
  if (justice === "2") return "api_publica_cnj";

  return null;
}
