import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { getFinancialEntryById } from "@/modules/financial/queries/financial";
import { FinancialActions } from "@/modules/financial/components/financial-actions";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function LancamentoDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const entry = await getFinancialEntryById(id);

  if (!entry) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title={ENTRY_TYPE_LABELS[entry.entry_type]}
        description={formatCurrencyBRL(entry.amount)}
        actions={
          <Link
            href={`/financeiro/${entry.id}/editar`}
            className={buttonVariants({ size: "lg" })}
          >
            Editar
          </Link>
        }
      />

      <div className="mb-4">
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
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          className={cn(
            "rounded-2xl border-border/80 shadow-soft lg:col-span-2",
            entry.status === "vencido" && "border-red-200"
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info
              label="Valor"
              value={formatCurrencyBRL(entry.amount)}
              highlight={entry.status === "vencido"}
            />
            <Info
              label="Vencimento"
              value={format(new Date(entry.due_at), "dd/MM/yyyy", {
                locale: ptBR,
              })}
              highlight={entry.status === "vencido"}
            />
            <Info
              label="Competência"
              value={
                entry.competence
                  ? format(new Date(entry.competence), "dd/MM/yyyy", {
                      locale: ptBR,
                    })
                  : "—"
              }
            />
            <Info label="Nota fiscal" value={entry.invoice_number || "—"} />
            <Info
              label="Contrato"
              value={entry.contract?.title || "—"}
            />
            <Info
              label="Processo"
              value={entry.process?.title || "—"}
            />
            <Info
              label="Escritório"
              value={
                entry.office?.trade_name || entry.office?.legal_name || "—"
              }
            />
            <Info
              label="Forma de pagamento"
              value={entry.payment_method || "—"}
            />
            <Info
              label="Pago em"
              value={
                entry.paid_at
                  ? format(new Date(entry.paid_at), "dd/MM/yyyy", {
                      locale: ptBR,
                    })
                  : "—"
              }
            />
            <Info label="Centro de custo" value={entry.cost_center || "—"} />
            {entry.notes ? (
              <div className="sm:col-span-2">
                <Info label="Observações" value={entry.notes} />
              </div>
            ) : null}
            {entry.contract ? (
              <Link
                href={`/contratos/${entry.contract.id}`}
                className="text-sm text-primary hover:underline"
              >
                Abrir contrato
              </Link>
            ) : null}
            {entry.process ? (
              <Link
                href={`/processos/${entry.process.id}`}
                className="text-sm text-primary hover:underline"
              >
                Abrir processo
              </Link>
            ) : null}
          </CardContent>
        </Card>

        <FinancialActions entryId={entry.id} status={entry.status} />
      </div>
    </div>
  );
}

function Info({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-sm font-medium",
          highlight ? "text-red-600" : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}
