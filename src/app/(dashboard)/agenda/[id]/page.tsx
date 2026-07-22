import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getEventById } from "@/modules/events/queries/events";
import { CompleteEventForm } from "@/modules/events/components/complete-event-form";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AgendaDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const event = await getEventById(id);

  if (!event) {
    notFound();
  }

  const isOverdue = event.status === "vencido";
  const canComplete =
    event.status === "pendente" ||
    event.status === "em_andamento" ||
    event.status === "vencido";

  return (
    <div>
      <PageHeader
        title={event.title}
        description={EVENT_TYPE_LABELS[event.event_type]}
        actions={
          <Link
            href={`/agenda/${event.id}/editar`}
            className={buttonVariants({ size: "lg" })}
          >
            Editar
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Badge variant={isOverdue ? "destructive" : "default"}>
          {EVENT_STATUS_LABELS[event.status]}
        </Badge>
        <Badge variant="secondary">{PRIORITY_LABELS[event.priority]}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          className={cn(
            "rounded-2xl border-border/80 shadow-soft lg:col-span-2",
            isOverdue && "border-red-200"
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info
              label="Data inicial"
              value={format(
                new Date(event.start_at),
                event.all_day ? "dd/MM/yyyy" : "dd/MM/yyyy HH:mm",
                { locale: ptBR }
              )}
              highlight={isOverdue}
            />
            <Info
              label="Data final"
              value={
                event.end_at
                  ? format(
                      new Date(event.end_at),
                      event.all_day ? "dd/MM/yyyy" : "dd/MM/yyyy HH:mm",
                      { locale: ptBR }
                    )
                  : "—"
              }
            />
            <Info label="Local" value={event.location || "—"} />
            <Info label="Link" value={event.meeting_url || "—"} />
            <div className="sm:col-span-2">
              <Info
                label="Processo"
                value={
                  event.process
                    ? `${event.process.title}${
                        event.process.process_number
                          ? ` (${event.process.process_number})`
                          : ""
                      }`
                    : "—"
                }
              />
              {event.process ? (
                <Link
                  href={`/processos/${event.process.id}`}
                  className="mt-1 inline-block text-sm text-primary hover:underline"
                >
                  Abrir processo
                </Link>
              ) : null}
            </div>
            <Info
              label="Escritório"
              value={
                event.office?.trade_name || event.office?.legal_name || "—"
              }
            />
            <Info
              label="Lembretes"
              value={
                event.reminder_settings.length
                  ? event.reminder_settings
                      .map((days) =>
                        days === 0 ? "no dia" : `${days} dia(s) antes`
                      )
                      .join(", ")
                  : "—"
              }
            />
            {event.description ? (
              <div className="sm:col-span-2">
                <Info label="Descrição" value={event.description} />
              </div>
            ) : null}
            {event.completed_at ? (
              <div className="sm:col-span-2 rounded-xl bg-green-50 p-3">
                <Info
                  label="Concluído em"
                  value={format(
                    new Date(event.completed_at),
                    "dd/MM/yyyy HH:mm",
                    { locale: ptBR }
                  )}
                />
                {event.completion_notes ? (
                  <p className="mt-2 text-sm text-stone-700">
                    {event.completion_notes}
                  </p>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <CompleteEventForm eventId={event.id} disabled={!canComplete} />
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
