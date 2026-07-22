import Link from "next/link";
import { format, isBefore } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { listEvents } from "@/modules/events/queries/events";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
} from "@/modules/events/types";
import { PRIORITY_LABELS } from "@/modules/processes/types";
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
import { cn } from "@/lib/utils";

type PageProps = {
  searchParams: Promise<{
    view?: string;
    status?: string;
    type?: string;
  }>;
};

export default async function AgendaPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const view = params.view ?? "lista";

  const events = await listEvents({
    status: params.status,
    eventType: params.type,
    overdueOnly: view === "vencidos",
    upcomingDays: view === "proximos" ? 7 : undefined,
  });

  const now = new Date();

  return (
    <div>
      <PageHeader
        title="Agenda e prazos"
        description="Calendário, prazos, audiências e compromissos."
        actions={
          <Link
            href="/agenda/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Novo prazo
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 5 para carregar
            prazos reais.
          </CardContent>
        </Card>
      ) : null}

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <FilterChip href="/agenda" label="Lista" active={view === "lista" && !params.status} />
          <FilterChip
            href="/agenda?view=proximos"
            label="Próximos 7 dias"
            active={view === "proximos"}
          />
          <FilterChip
            href="/agenda?view=vencidos"
            label="Vencidos"
            active={view === "vencidos"}
          />
          <FilterChip
            href="/agenda?type=audiencia"
            label="Audiências"
            active={params.type === "audiencia"}
          />
          <FilterChip
            href="/agenda?status=pendente"
            label="Pendentes"
            active={params.status === "pendente"}
          />
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {view === "vencidos"
              ? "Prazos vencidos"
              : view === "proximos"
                ? "Prazos dos próximos 7 dias"
                : "Agenda"}
          </CardTitle>
          <CardDescription>{events.length} registro(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum prazo encontrado.
            </div>
          ) : (
            <ul className="space-y-3">
              {events.map((event) => {
                const overdue =
                  event.status === "vencido" ||
                  (["pendente", "em_andamento"].includes(event.status) &&
                    isBefore(new Date(event.start_at), now));

                return (
                  <li key={event.id}>
                    <Link
                      href={`/agenda/${event.id}`}
                      className={cn(
                        "block rounded-xl border px-4 py-3 transition-colors hover:bg-muted/70",
                        overdue
                          ? "border-red-200 bg-red-50/60"
                          : "border-border/80 bg-white"
                      )}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p
                            className={cn(
                              "font-semibold",
                              overdue ? "text-red-700" : "text-foreground"
                            )}
                          >
                            {event.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {EVENT_TYPE_LABELS[event.event_type]}
                            {event.process
                              ? ` · ${event.process.title}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={overdue ? "destructive" : "outline"}>
                            {EVENT_STATUS_LABELS[event.status]}
                          </Badge>
                          <Badge variant="secondary">
                            {PRIORITY_LABELS[event.priority]}
                          </Badge>
                        </div>
                      </div>
                      <p
                        className={cn(
                          "mt-2 text-sm",
                          overdue ? "font-medium text-red-600" : "text-muted-foreground"
                        )}
                      >
                        {format(
                          new Date(event.start_at),
                          event.all_day
                            ? "dd/MM/yyyy"
                            : "dd/MM/yyyy 'às' HH:mm",
                          { locale: ptBR }
                        )}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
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
