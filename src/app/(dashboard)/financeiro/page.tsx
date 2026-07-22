import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import {
  getFinancialSummary,
  listFinancialEntries,
} from "@/modules/financial/queries/financial";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
} from "@/modules/financial/types";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type PageProps = {
  searchParams: Promise<{
    status?: string;
    type?: string;
    overdue?: string;
  }>;
};

export default async function FinanceiroPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [entries, summary] = await Promise.all([
    listFinancialEntries({
      status: params.status,
      entryType: params.type,
      overdueOnly: params.overdue === "1",
    }),
    getFinancialSummary(),
  ]);

  return (
    <div>
      <PageHeader
        title="Financeiro"
        description="Parcelas, honorários, despesas e pagamentos."
        actions={
          <Link
            href="/financeiro/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Novo lançamento
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 7 para carregar
            lançamentos reais.
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          title="Despesa do mês"
          value={formatCurrencyBRL(summary.monthExpense)}
        />
        <Kpi
          title="Pagamentos vencidos"
          value={formatCurrencyBRL(summary.overdueAmount)}
          hint={`${summary.overdueCount} lançamento(s)`}
          danger
        />
        <Kpi
          title="Pendências"
          value={formatCurrencyBRL(summary.pendingAmount)}
        />
        <Kpi
          title="Provisões"
          value={formatCurrencyBRL(summary.provisionTotal)}
        />
      </div>

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <FilterChip
            href="/financeiro"
            label="Todos"
            active={!params.status && !params.overdue && !params.type}
          />
          <FilterChip
            href="/financeiro?overdue=1"
            label="Vencidos"
            active={params.overdue === "1"}
          />
          <FilterChip
            href="/financeiro?status=aprovado"
            label="Aprovados"
            active={params.status === "aprovado"}
          />
          <FilterChip
            href="/financeiro?status=pago"
            label="Pagos"
            active={params.status === "pago"}
          />
          <FilterChip
            href="/financeiro?type=honorario_exito"
            label="Êxitos"
            active={params.type === "honorario_exito"}
          />
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Lançamentos financeiros
          </CardTitle>
          <CardDescription>{entries.length} registro(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum lançamento encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Vínculo</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <Link
                            href={`/financeiro/${entry.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {ENTRY_TYPE_LABELS[entry.entry_type]}
                          </Link>
                          {entry.invoice_number ? (
                            <p className="text-xs text-muted-foreground">
                              NF {entry.invoice_number}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {entry.contract?.title ||
                            entry.process?.title ||
                            entry.office?.trade_name ||
                            entry.office?.legal_name ||
                            "—"}
                        </TableCell>
                        <TableCell>
                          {format(new Date(entry.due_at), "dd/MM/yyyy", {
                            locale: ptBR,
                          })}
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrencyBRL(entry.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              entry.status === "vencido"
                                ? "destructive"
                                : entry.status === "pago"
                                  ? "default"
                                  : "outline"
                            }
                          >
                            {ENTRY_STATUS_LABELS[entry.status]}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {entries.map((entry) => (
                  <Link
                    key={entry.id}
                    href={`/financeiro/${entry.id}`}
                    className={cn(
                      "rounded-xl border bg-white p-4 shadow-sm",
                      entry.status === "vencido"
                        ? "border-red-200"
                        : "border-border/80"
                    )}
                  >
                    <p className="font-semibold text-foreground">
                      {ENTRY_TYPE_LABELS[entry.entry_type]}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatCurrencyBRL(entry.amount)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ENTRY_STATUS_LABELS[entry.status]} ·{" "}
                      {format(new Date(entry.due_at), "dd/MM/yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </Link>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({
  title,
  value,
  hint,
  danger,
}: {
  title: string;
  value: string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <Card
      className={cn(
        "rounded-2xl border-border/80 shadow-soft",
        danger && "border-red-200"
      )}
    >
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle
          className={cn(
            "text-2xl font-bold",
            danger && "text-red-600"
          )}
        >
          {value}
        </CardTitle>
        {hint ? (
          <p className="text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </CardHeader>
    </Card>
  );
}

function FilterChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-full px-4 py-2 text-xs font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:bg-muted"
      )}
    >
      {label}
    </Link>
  );
}
