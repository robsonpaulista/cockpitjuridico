import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { hasSupabaseConfig } from "@/lib/env";
import { listProcesses } from "@/modules/processes/queries/processes";
import {
  PRIORITY_LABELS,
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
} from "@/modules/processes/types";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SyncAllProcessesHistoryButton } from "@/modules/processes/components/sync-all-processes-history-button";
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

function formatProcessDate(value: string | null): string {
  if (!value) return "—";
  return format(new Date(value), "dd/MM/yyyy HH:mm", { locale: ptBR });
}

type PageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    risk?: string;
  }>;
};

export default async function ProcessosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const processes = await listProcesses({
    q: params.q,
    status: params.status,
    riskLevel: params.risk,
  });

  return (
    <div>
      <PageHeader
        title="Processos"
        description="Cadastro, listagem e acompanhamento processual."
        actions={
          <>
            <SyncAllProcessesHistoryButton
              processes={processes
                .filter(
                  (process) =>
                    Boolean(process.process_number?.trim()) ||
                    Boolean(process.normalized_process_number?.trim())
                )
                .map((process) => ({
                  id: process.id,
                  title: process.title,
                  processNumber:
                    process.process_number ||
                    process.normalized_process_number ||
                    "",
                }))}
            />
            <Link
              href="/processos/importar"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Importar PDF
            </Link>
            <Link
              href="/processos/novo"
              className={buttonVariants({ size: "lg" })}
            >
              Novo processo
            </Link>
          </>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 4 para carregar
            processos reais.
          </CardContent>
        </Card>
      ) : null}

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <FilterChip href="/processos" label="Todos" active={!params.status && !params.risk} />
          <FilterChip
            href="/processos?status=abertos"
            label="Em andamento"
            active={params.status === "abertos"}
          />
          <FilterChip
            href="/processos?status=ativo"
            label="Status ativo"
            active={params.status === "ativo"}
          />
          <FilterChip
            href="/processos?risk=alto"
            label="Risco alto"
            active={params.risk === "alto"}
          />
          <FilterChip
            href="/processos?risk=critico"
            label="Risco crítico"
            active={params.risk === "critico"}
          />
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Processos jurídicos
          </CardTitle>
          <CardDescription>{processes.length} registro(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {processes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum processo encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Processo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Risco</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Última consulta</TableHead>
                      <TableHead>Última movimentação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {processes.map((process) => (
                      <TableRow key={process.id}>
                        <TableCell>
                          <Link
                            href={`/processos/${process.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {process.title}
                          </Link>
                          <p className="mt-0.5 line-clamp-2 max-w-[320px] text-xs text-muted-foreground whitespace-normal">
                            {process.subject?.trim() || "Sem assunto"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p>{PROCESS_STATUS_LABELS[process.status]}</p>
                            {process.current_stage ? (
                              <p className="mt-0.5 line-clamp-2 max-w-[220px] text-xs text-muted-foreground whitespace-normal">
                                {process.current_stage}
                              </p>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              process.risk_level === "alto" ||
                              process.risk_level === "critico"
                                ? "destructive"
                                : "outline"
                            }
                          >
                            {RISK_LEVEL_LABELS[process.risk_level]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {PRIORITY_LABELS[process.priority]}
                        </TableCell>
                        <TableCell>
                          {process.claim_value !== null
                            ? formatCurrencyBRL(process.claim_value)
                            : "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatProcessDate(process.last_history_sync_at)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatProcessDate(process.last_movement_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {processes.map((process) => (
                  <Link
                    key={process.id}
                    href={`/processos/${process.id}`}
                    className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-foreground">
                      {process.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {process.subject?.trim() || "Sem assunto"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {PROCESS_STATUS_LABELS[process.status]} ·{" "}
                      {RISK_LEVEL_LABELS[process.risk_level]}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Consulta: {formatProcessDate(process.last_history_sync_at)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Movimentação:{" "}
                      {formatProcessDate(process.last_movement_at)}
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
          ? "bg-primary text-primary-foreground shadow-glow"
          : "bg-card text-muted-foreground shadow-soft hover:bg-accent hover:text-accent-foreground"
      )}
    >
      {label}
    </Link>
  );
}
