import { describe, expect, it } from "vitest";
import {
  inferProcessStatusFromDatajudMovements,
  mapDatajudMovementToStatus,
} from "@/modules/integrations/utils/map-datajud-status";

describe("mapDatajudMovementToStatus", () => {
  it("mapeia suspensão por código CNJ", () => {
    expect(mapDatajudMovementToStatus({ codigo: 11009, title: "X" })).toBe(
      "suspenso"
    );
  });

  it("mapeia arquivamento pelo nome", () => {
    expect(
      mapDatajudMovementToStatus({ title: "Arquivamento Definitivo" })
    ).toBe("arquivado");
  });

  it("mapeia recurso pelo nome", () => {
    expect(
      mapDatajudMovementToStatus({ title: "Interposição de Agravo de Instrumento" })
    ).toBe("em_recurso");
  });

  it("mapeia sentença como aguardando decisão", () => {
    expect(mapDatajudMovementToStatus({ title: "Sentença" })).toBe(
      "aguardando_decisao"
    );
  });

  it("mapeia acordo", () => {
    expect(
      mapDatajudMovementToStatus({ title: "Homologação de Acordo" })
    ).toBe("acordo");
  });

  it("mapeia movimentação ordinária como ativo", () => {
    expect(mapDatajudMovementToStatus({ title: "Juntada de Petição" })).toBe(
      "ativo"
    );
  });
});

describe("inferProcessStatusFromDatajudMovements", () => {
  it("usa a movimentação mais recente mapeável", () => {
    const status = inferProcessStatusFromDatajudMovements([
      { title: "Suspensão do Processo" },
      { title: "Juntada de Petição" },
    ]);
    expect(status).toBe("suspenso");
  });

  it("usa fallback quando nada mapeia", () => {
    expect(inferProcessStatusFromDatajudMovements([], "novo")).toBe("novo");
  });
});
