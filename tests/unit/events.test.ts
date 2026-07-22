import { describe, expect, it } from "vitest";
import { toIsoDateTime } from "@/modules/events/utils/mappers";

describe("event date helpers", () => {
  it("converte data de dia inteiro para ISO", () => {
    const iso = toIsoDateTime("2026-07-20", true);
    expect(iso).toContain("2026-07-20");
  });

  it("converte datetime local para ISO", () => {
    const iso = toIsoDateTime("2026-07-20T15:30");
    expect(new Date(iso).toISOString()).toBe(iso);
  });
});
