import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { listContracts } from "@/modules/contracts/queries/contracts";
import {
  CONTRACT_STATUS_LABELS,
  FEE_MODEL_LABELS,
} from "@/modules/contracts/types";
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
    expiring?: string;
  }>;
};

export default async function ContratosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const contracts = await listContracts({
    status: params.status,
    expiringSoon: params.expiring === "1",
  });

  return (
    <div>
      <PageHeader
        title="Contratos"
        description="Gestão de contratos, aditivos e obrigações."
        actions={
          <Link
            href="/contratos/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Novo contrato
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 6 para carregar
            contratos reais.
          </CardContent>
        </Card>
      ) : null}

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <FilterChip href="/contratos" label="Todos" active={!params.status && !params.expiring} />
          <FilterChip
            href="/contratos?status=ativo"
            label="Ativos"
            active={params.status === "ativo"}
          />
          <FilterChip
            href="/contratos?expiring=1"
            label="Próximos do vencimento"
            active={params.expiring === "1"}
          />
          <FilterChip
            href="/contratos?status=encerrado"
            label="Encerrados"
            active={params.status === "encerrado"}
          />
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Contratos jurídicos
          </CardTitle>
          <CardDescription>{contracts.length} registro(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {contracts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum contrato encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Contrato</TableHead>
                      <TableHead>Escritório</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Remuneração</TableHead>
                      <TableHead>Término</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contracts.map((contract) => (
                      <TableRow key={contract.id}>
                        <TableCell>
                          <Link
                            href={`/contratos/${contract.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {contract.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {contract.contract_number}
                          </p>
                        </TableCell>
                        <TableCell>
                          {contract.office?.trade_name ||
                            contract.office?.legal_name ||
                            "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              contract.status === "proximo_vencimento"
                                ? "destructive"
                                : contract.status === "ativo"
                                  ? "default"
                                  : "outline"
                            }
                          >
                            {CONTRACT_STATUS_LABELS[contract.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {FEE_MODEL_LABELS[contract.fee_model]}
                          {contract.monthly_value !== null
                            ? ` · ${formatCurrencyBRL(contract.monthly_value)}`
                            : ""}
                        </TableCell>
                        <TableCell>
                          {contract.ends_at
                            ? format(new Date(contract.ends_at), "dd/MM/yyyy", {
                                locale: ptBR,
                              })
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {contracts.map((contract) => (
                  <Link
                    key={contract.id}
                    href={`/contratos/${contract.id}`}
                    className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-foreground">
                      {contract.title}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {CONTRACT_STATUS_LABELS[contract.status]} ·{" "}
                      {contract.contract_number}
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
