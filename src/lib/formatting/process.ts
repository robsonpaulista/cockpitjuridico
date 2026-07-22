/**
 * Normaliza número de processo removendo máscaras.
 * Formato CNJ esperado: NNNNNNN-DD.AAAA.J.TR.OOOO
 */
export function normalizeProcessNumber(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatCnjProcessNumber(normalized: string): string | null {
  const digits = normalizeProcessNumber(normalized);
  if (digits.length !== 20) {
    return null;
  }

  return `${digits.slice(0, 7)}-${digits.slice(7, 9)}.${digits.slice(9, 13)}.${digits.slice(13, 14)}.${digits.slice(14, 16)}.${digits.slice(16, 20)}`;
}

export function normalizeDocument(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}
