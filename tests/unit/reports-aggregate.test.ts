import { describe, expect, it } from "vitest";
import {
  bucketsFromMap,
  incrementBucket,
  toCsv,
} from "@/modules/reports/utils/aggregate";
import type { ReportBucket } from "@/modules/reports/types";

describe("report aggregate", () => {
  it("incrementa buckets e ordena por contagem", () => {
    const map = new Map<string, ReportBucket>();
    incrementBucket(map, "a", "A");
    incrementBucket(map, "b", "B");
    incrementBucket(map, "a", "A", 10);
    const buckets = bucketsFromMap(map);
    expect(buckets[0]?.key).toBe("a");
    expect(buckets[0]?.count).toBe(2);
    expect(buckets[0]?.amount).toBe(10);
  });

  it("gera CSV com escape", () => {
    const csv = toCsv([
      ["nome", "obs"],
      ["Contrato", 'valor; "especial"'],
    ]);
    expect(csv).toContain('"valor; ""especial"""');
  });
});
