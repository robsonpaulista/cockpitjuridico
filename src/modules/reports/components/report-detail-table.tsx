import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DetailReport } from "@/modules/reports/utils/build-detail-report";
import { cn } from "@/lib/utils";

type ReportDetailTableProps = {
  report: DetailReport;
};

export function ReportDetailTable({ report }: ReportDetailTableProps) {
  if (report.rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
        Nenhum registro encontrado com os filtros selecionados.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {report.columns.map((column) => (
              <TableHead
                key={column.key}
                className={cn(column.align === "right" && "text-right")}
              >
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TableRow key={row.id}>
              {report.columns.map((column, index) => {
                const value = row.cells[column.key] ?? "—";
                const content =
                  index === 0 && row.href ? (
                    <Link
                      href={row.href}
                      className="font-medium text-primary hover:underline"
                    >
                      {value}
                    </Link>
                  ) : (
                    value
                  );

                return (
                  <TableCell
                    key={`${row.id}-${column.key}`}
                    className={cn(
                      column.align === "right" && "text-right font-medium",
                      index === 0 && "whitespace-nowrap"
                    )}
                  >
                    {content}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
