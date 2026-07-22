import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CalendarClock,
  FileWarning,
  FolderOpen,
  Wallet,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { listUrgentEvents } from "@/modules/events/queries/events";
import { EVENT_STATUS_LABELS } from "@/modules/events/types";
import { listExpiringContracts } from "@/modules/contracts/queries/contracts";
import {
  listProcesses,
  listProcessMovements,
} from "@/modules/processes/queries/processes";
import { listOverdueFinancialEntries } from "@/modules/financial/queries/financial";
import { ENTRY_TYPE_LABELS } from "@/modules/financial/types";
import { getExecutiveReport } from "@/modules/reports/queries/reports";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const configured = hasSupabaseConfig();

  const [report, urgentEvents, expiringContracts, overdueEntries, activeProcesses] =
    configured
      ? await Promise.all([
          getExecutiveReport(),
          listUrgentEvents(6),
          listExpiringContracts(5),
          listOverdueFinancialEntries(6),
          listProcesses({ status: "abertos" }),
        ])
      : [null, [], [], [], []];

  const processes = activeProcesses;
  const recentMovements = configured
    ? (
        await Promise.all(
          processes.slice(0, 3).map((process) => listProcessMovements(process.id))
        )
      )
        .flat()
        .sort(
          (a, b) =>
            new Date(b.movement_date).getTime() -
            new Date(a.movement_date).getTime()
        )
        .slice(0, 6)
    : [];

  const activeCount = report?.legal.active ?? 0;
  const totalCount = Math.max(report?.legal.total ?? 1, 1);
  const upcoming = report?.deadlines.upcoming7 ?? 0;
  const overdueDeadlines = report?.deadlines.overdue ?? 0;
  const highRisk = report?.legal.highRisk ?? 0;
  const expiring = report?.contracts.expiringSoon ?? 0;
  const docs = report?.documents.total ?? 0;

  const kpiCards = [
    {
      title: "Processos ativos",
      value: configured && report ? String(activeCount) : "—",
      description:
        configured && report
          ? `${report.legal.total} no total`
          : "Aguardando integração com o banco",
      icon: Briefcase,
      href: "/processos?status=abertos",
      tone: "primary" as const,
      progress: configured ? Math.round((activeCount / totalCount) * 100) : 0,
    },
    {
      title: "Prazos próximos (7 dias)",
      value: configured && report ? String(upcoming) : "—",
      description:
        configured && report
          ? `${overdueDeadlines} vencido(s)`
          : "Serão carregados com o Supabase",
      icon: CalendarClock,
      href: "/agenda?view=proximos",
      tone: overdueDeadlines > 0 ? ("rose" as const) : ("sky" as const),
      progress: Math.min(100, upcoming * 20 + overdueDeadlines * 30),
    },
    {
      title: "Risco alto",
      value: configured && report ? String(highRisk) : "—",
      description: "Processos alto/crítico",
      icon: AlertTriangle,
      href: "/processos?risk=alto",
      tone: highRisk > 0 ? ("rose" as const) : ("emerald" as const),
      progress: Math.min(100, highRisk * 25),
    },
    {
      title: "Contratos a vencer",
      value: configured && report ? String(expiring) : "—",
      description: configured ? "Próximos 30 dias" : "Disponível com o Supabase",
      icon: FileWarning,
      href: "/contratos?expiring=1",
      tone: "amber" as const,
      progress: Math.min(100, expiring * 20),
    },
    {
      title: "Despesa do mês",
      value:
        configured && report?.financial
          ? formatCurrencyBRL(report.financial.monthExpense)
          : "—",
      description:
        configured && report?.financial
          ? `${report.financial.overdueCount} pagamento(s) vencido(s)`
          : configured
            ? "Sem acesso financeiro"
            : "Aguardando integração com o banco",
      icon: Wallet,
      href: "/financeiro",
      tone: "emerald" as const,
      progress:
        configured && report?.financial
          ? Math.min(100, report.financial.overdueCount * 20 + 35)
          : 20,
    },
    {
      title: "Documentos",
      value: configured && report ? String(docs) : "—",
      description: configured ? "Arquivos na biblioteca" : "Fase 8",
      icon: FolderOpen,
      href: "/documentos",
      tone: "slate" as const,
      progress: Math.min(100, docs * 8 + 15),
    },
  ];

  return (
    <div>
      <PageHeader
        variant="hero"
        eyebrow="Cockpit"
        title="Visão geral"
        description="Acompanhe processos, prazos, riscos e financeiro em um único painel executivo."
        actions={
          <Link
            href="/relatorios"
            className={cn(
              buttonVariants({ variant: "secondary", size: "lg" }),
              "border-0 bg-white text-primary shadow-none hover:bg-white/90"
            )}
          >
            Ver relatórios
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpiCards.map((kpi) => (
          <StatCard key={kpi.title} {...kpi} />
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-[#e8f3fc] to-transparent px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Prazos mais urgentes
              </h2>
              <p className="text-xs text-muted-foreground">
                Vencidos e próximos de 7 dias
              </p>
            </div>
            <Link
              href="/agenda?view=proximos"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Agenda
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="p-4">
            {urgentEvents.length === 0 ? (
              <EmptyState message="Nenhum prazo urgente no momento." />
            ) : (
              <ul className="space-y-2.5">
                {urgentEvents.map((event) => {
                  const overdue = event.status === "vencido";
                  const processLabel =
                    event.process?.title ||
                    event.process?.process_number ||
                    null;
                  const observation = event.description?.trim() || null;

                  return (
                    <li key={event.id}>
                      <Link
                        href={`/agenda/${event.id}`}
                        className={cn(
                          "block rounded-2xl border px-3.5 py-3 transition-colors",
                          overdue
                            ? "border-red-200 bg-gradient-to-r from-red-50 to-white hover:from-red-50/90"
                            : "border-border/70 bg-gradient-to-r from-[#f8fbff] to-white hover:from-[#eef6fc]"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              "text-sm font-semibold",
                              overdue ? "text-red-700" : "text-ink"
                            )}
                          >
                            {event.title}
                          </p>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              overdue
                                ? "bg-red-100 text-red-700"
                                : "bg-primary/10 text-primary"
                            )}
                          >
                            {EVENT_STATUS_LABELS[event.status]}
                          </span>
                        </div>

                        {processLabel ? (
                          <p className="mt-1 line-clamp-2 text-xs font-medium text-primary/90">
                            Processo:{" "}
                            {event.process?.process_number
                              ? `${event.process.title} · ${event.process.process_number}`
                              : event.process?.title}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Sem processo vinculado
                          </p>
                        )}

                        {observation ? (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            Obs.: {observation}
                          </p>
                        ) : null}

                        <p className="mt-2 text-xs font-medium text-[#5e6266]">
                          {format(new Date(event.start_at), "dd/MM/yyyy HH:mm", {
                            locale: ptBR,
                          })}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-[#eef7ff] to-transparent px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Últimas movimentações
              </h2>
              <p className="text-xs text-muted-foreground">
                Atualizações recentes dos processos ativos
              </p>
            </div>
          </div>
          <div className="p-4">
            {recentMovements.length === 0 ? (
              <EmptyState message="Nenhuma movimentação disponível." />
            ) : (
              <ul className="space-y-2.5">
                {recentMovements.map((movement, index) => (
                  <li
                    key={movement.id}
                    className="flex gap-3 rounded-2xl border border-border/70 bg-white px-3.5 py-3"
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {movement.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {format(
                          new Date(movement.movement_date),
                          "dd/MM/yyyy HH:mm",
                          { locale: ptBR }
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-[#fff6e8] to-transparent px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Contratos próximos do vencimento
              </h2>
              <p className="text-xs text-muted-foreground">
                Alertas dos próximos 30 dias
              </p>
            </div>
            <Link
              href="/contratos?expiring=1"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#e08900] hover:underline"
            >
              Contratos
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="p-4">
            {expiringContracts.length === 0 ? (
              <EmptyState message="Nenhum contrato próximo do vencimento." />
            ) : (
              <ul className="space-y-2.5">
                {expiringContracts.map((contract) => (
                  <li key={contract.id}>
                    <Link
                      href={`/contratos/${contract.id}`}
                      className="block rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-white px-3.5 py-3 hover:from-amber-50/90"
                    >
                      <p className="text-sm font-semibold text-ink">
                        {contract.title}
                      </p>
                      <p className="mt-1 text-xs font-medium text-amber-700">
                        {contract.ends_at
                          ? `Vence em ${format(new Date(contract.ends_at), "dd/MM/yyyy", { locale: ptBR })}`
                          : "Sem data"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-red-50 to-transparent px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Pagamentos vencidos
              </h2>
              <p className="text-xs font-medium text-red-600/80">
                {configured && report?.financial
                  ? formatCurrencyBRL(report.financial.overdueAmount)
                  : "Aguardando Supabase"}
              </p>
            </div>
            <Link
              href="/financeiro?overdue=1"
              className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline"
            >
              Financeiro
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="p-4">
            {overdueEntries.length === 0 ? (
              <EmptyState message="Nenhum pagamento vencido." />
            ) : (
              <ul className="space-y-2.5">
                {overdueEntries.map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/financeiro/${entry.id}`}
                      className="block rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-white px-3.5 py-3 hover:from-red-50/90"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-red-700">
                          {ENTRY_TYPE_LABELS[entry.entry_type]}
                        </p>
                        <span className="text-sm font-bold text-red-700">
                          {formatCurrencyBRL(entry.amount)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-red-600/80">
                        Venceu em{" "}
                        {format(new Date(entry.due_at), "dd/MM/yyyy", {
                          locale: ptBR,
                        })}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/80 bg-[#f8fafc] px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
