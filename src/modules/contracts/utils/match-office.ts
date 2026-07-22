import type { Office } from "@/types/office";

export function normalizePartyName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(sociedade de advogados|advogados|ltda|s\/a|sa|me|epp|eireli)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function findMatchingOffice(
  offices: Array<Pick<Office, "id" | "legal_name" | "trade_name" | "cnpj">>,
  options: { name?: string | null; cnpj?: string | null }
): Pick<Office, "id" | "legal_name" | "trade_name" | "cnpj"> | null {
  const cnpjDigits = options.cnpj?.replace(/\D/g, "") ?? "";
  if (cnpjDigits.length >= 11) {
    const byCnpj = offices.find(
      (office) => (office.cnpj ?? "").replace(/\D/g, "") === cnpjDigits
    );
    if (byCnpj) return byCnpj;
  }

  const target = options.name ? normalizePartyName(options.name) : "";
  if (!target || target.length < 4) return null;

  let best:
    | {
        office: Pick<Office, "id" | "legal_name" | "trade_name" | "cnpj">;
        score: number;
      }
    | null = null;

  for (const office of offices) {
    const candidates = [office.legal_name, office.trade_name]
      .filter(Boolean)
      .map((value) => normalizePartyName(value as string));

    for (const candidate of candidates) {
      if (!candidate) continue;
      let score = 0;
      if (candidate === target) score = 100;
      else if (candidate.includes(target) || target.includes(candidate)) score = 80;
      else {
        const targetTokens = new Set(target.split(" ").filter((t) => t.length > 2));
        const candidateTokens = candidate.split(" ").filter((t) => t.length > 2);
        const overlap = candidateTokens.filter((token) => targetTokens.has(token));
        if (overlap.length >= 2) {
          score = Math.round((overlap.length / Math.max(targetTokens.size, 1)) * 70);
        }
      }

      if (score >= 60 && (!best || score > best.score)) {
        best = { office, score };
      }
    }
  }

  return best?.office ?? null;
}
