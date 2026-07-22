import type { ReportBucket } from "@/modules/reports/types";

export function incrementBucket(
  map: Map<string, ReportBucket>,
  key: string,
  label: string,
  amount = 0
) {
  const current = map.get(key);
  if (current) {
    current.count += 1;
    if (amount) {
      current.amount = (current.amount ?? 0) + amount;
    }
    return;
  }

  map.set(key, {
    key,
    label,
    count: 1,
    amount: amount || undefined,
  });
}

export function bucketsFromMap(map: Map<string, ReportBucket>): ReportBucket[] {
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function toCsv(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const value = cell ?? "";
          if (/[",\n;]/.test(value)) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(";")
    )
    .join("\n");
}
