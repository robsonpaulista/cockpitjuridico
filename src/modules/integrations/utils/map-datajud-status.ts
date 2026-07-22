import type { ProcessStatus } from "@/types/process";

/** Códigos CNJ (Tabela Unificada de Movimentos) mais relevantes. */
const STATUS_BY_CODE: Record<number, ProcessStatus> = {
  // Suspensão / sobrestamento
  25: "suspenso",
  11009: "suspenso",
  11012: "suspenso",
  265: "suspenso",
  // Acordo / conciliação
  466: "acordo",
  377: "acordo",
  378: "acordo",
  // Arquivamento / baixa
  22: "arquivado",
  246: "arquivado",
  245: "arquivado",
  861: "arquivado",
  848: "arquivado",
  493: "arquivado",
  // Recurso
  132: "em_recurso",
  198: "em_recurso",
  200: "em_recurso",
  230: "em_recurso",
  237: "em_recurso",
  978: "em_recurso",
  1042: "em_recurso",
  1043: "em_recurso",
  // Decisão / sentença (aguardando desdobramento)
  193: "aguardando_decisao",
  196: "aguardando_decisao",
  218: "aguardando_decisao",
  219: "aguardando_decisao",
  220: "aguardando_decisao",
  385: "aguardando_decisao",
  456: "aguardando_decisao",
  457: "aguardando_decisao",
  458: "aguardando_decisao",
  463: "aguardando_decisao",
};

type MovementLike = {
  title?: string | null;
  codigo?: number | null;
  movementType?: string | null;
};

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

function statusFromTitle(title: string): ProcessStatus | null {
  const text = normalizeText(title);
  if (!text) return null;

  if (
    /arquiv|baixa definitiva|baixado|remessa ao arquivo|extin[cç][aã]o do processo/.test(
      text
    )
  ) {
    if (/favoravel|procedente|procedencia/.test(text)) {
      return "encerrado_favoravel";
    }
    if (/desfavoravel|improcedente|improcedencia|extinto/.test(text)) {
      return "encerrado_desfavoravel";
    }
    return "arquivado";
  }

  if (
    /acordo|conciliacao|transacao|homologacao de acordo|cumprimento de acordo/.test(
      text
    )
  ) {
    return "acordo";
  }

  if (
    /suspens|sobrest|sobrestamento|parado por|pendente de jurisdicao/.test(text)
  ) {
    return "suspenso";
  }

  if (
    /recurso|apelacao|agravo|embargos de declaracao|embargos infringentes|reexame necessario|contrarrazoes|especial|extraordinario/.test(
      text
    )
  ) {
    return "em_recurso";
  }

  if (
    /sentenca|julgado|julgamento|decisao|despacho decis|merito|procedente|improcedente|transito em julgado/.test(
      text
    )
  ) {
    if (/procedente|favoravel|provido/.test(text) && /definit|transit/.test(text)) {
      return "encerrado_favoravel";
    }
    if (
      /improcedente|desfavoravel|negado|desprovido/.test(text) &&
      /definit|transit/.test(text)
    ) {
      return "encerrado_desfavoravel";
    }
    return "aguardando_decisao";
  }

  if (
    /aguardando documentos|juntada pendente|intimacao para juntar|prazo para apresentar/.test(
      text
    )
  ) {
    return "aguardando_documentos";
  }

  if (
    /distribuido|distribuicao|citacao|citado|intimacao|conclusos|remessa|recebido|autuacao|protocolado|peticao|juntada|vista|audiencia|pauta/.test(
      text
    )
  ) {
    return "ativo";
  }

  return null;
}

function resolveCodigo(movement: MovementLike): number | null {
  if (typeof movement.codigo === "number" && Number.isFinite(movement.codigo)) {
    return movement.codigo;
  }
  if (movement.movementType && /^\d+$/.test(movement.movementType)) {
    return Number(movement.movementType);
  }
  return null;
}

/**
 * Infere o status interno a partir da movimentação mais recente do DataJud.
 * Usa código CNJ quando conhecido; senão, heurística pelo nome do movimento.
 */
export function mapDatajudMovementToStatus(
  movement: MovementLike | null | undefined
): ProcessStatus | null {
  if (!movement) return null;

  const codigo = resolveCodigo(movement);
  if (codigo != null && STATUS_BY_CODE[codigo]) {
    return STATUS_BY_CODE[codigo];
  }

  if (movement.title) {
    return statusFromTitle(movement.title);
  }

  return null;
}

/**
 * Escolhe o status a partir da lista (já ordenada do mais recente ao mais antigo).
 * Percorre os movimentos recentes até achar um mapeamento confiável.
 */
export function inferProcessStatusFromDatajudMovements(
  movements: MovementLike[],
  fallback: ProcessStatus = "ativo"
): ProcessStatus {
  for (const movement of movements.slice(0, 8)) {
    const mapped = mapDatajudMovementToStatus(movement);
    if (mapped) return mapped;
  }
  return fallback;
}
