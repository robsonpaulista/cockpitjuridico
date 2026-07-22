import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import {
  getProcessById,
  listProcessMovements,
  listProcessParties,
} from "@/modules/processes/queries/processes";
import { listEventsByProcess } from "@/modules/events/queries/events";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
} from "@/modules/events/types";
import { listDocumentsByProcess } from "@/modules/documents/queries/documents";
import { RelatedDocumentsList } from "@/modules/documents/components/related-documents-list";
import {
  PARTY_TYPE_LABELS,
  PRIORITY_LABELS,
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
} from "@/modules/processes/types";
import {
  AddMovementForm,
  AddPartyForm,
} from "@/modules/processes/components/process-side-forms";
import { SyncProcessHistoryButton } from "@/modules/processes/components/sync-process-history-button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProcessoDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const process = await getProcessById(id);

  if (!process) {
    notFound();
  }

  const [parties, movements, events, documents] = await Promise.all([
    listProcessParties(process.id),
    listProcessMovements(process.id),
    listEventsByProcess(process.id),
    listDocumentsByProcess(process.id),
  ]);

  const canSyncHistory = Boolean(
    process.normalized_process_number || process.process_number
  );

  return (
    <div>
      <PageHeader
        title={process.title}
        description={
          process.process_number ||
          process.internal_code ||
          "Processo sem número definitivo"
        }
        actions={
          <>
            <SyncProcessHistoryButton
              processId={process.id}
              disabled={!canSyncHistory}
            />
            <Link
              href={`/processos/${process.id}/editar`}
              className={buttonVariants({ size: "lg" })}
            >
              Editar
            </Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Badge>{PROCESS_STATUS_LABELS[process.status]}</Badge>
        <Badge
          variant={
            process.risk_level === "alto" || process.risk_level === "critico"
              ? "destructive"
              : "outline"
          }
        >
          Risco {RISK_LEVEL_LABELS[process.risk_level]}
        </Badge>
        <Badge variant="secondary">
          Prioridade {PRIORITY_LABELS[process.priority]}
        </Badge>
      </div>

      <Tabs defaultValue="visao-geral">
        <TabsList className="mb-4 flex h-auto flex-wrap gap-1 rounded-xl bg-muted p-1">
          <TabsTrigger value="visao-geral" className="rounded-lg">
            Visão geral
          </TabsTrigger>
          <TabsTrigger value="timeline" className="rounded-lg">
            Linha do tempo
          </TabsTrigger>
          <TabsTrigger value="partes" className="rounded-lg">
            Partes
          </TabsTrigger>
          <TabsTrigger value="prazos" className="rounded-lg">
            Prazos
          </TabsTrigger>
          <TabsTrigger value="documentos" className="rounded-lg">
            Documentos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <InfoCard
              title="Valor da causa"
              value={
                process.claim_value !== null
                  ? formatCurrencyBRL(process.claim_value)
                  : "—"
              }
            />
            <InfoCard
              title="Área jurídica"
              value={process.legal_area || "—"}
            />
            <InfoCard title="Tribunal" value={process.court || "—"} />
            <InfoCard
              title="Distribuição"
              value={
                process.distribution_date
                  ? format(new Date(process.distribution_date), "dd/MM/yyyy", {
                      locale: ptBR,
                    })
                  : "—"
              }
            />
            <InfoCard
              title="Última movimentação"
              value={
                process.last_movement_at
                  ? format(new Date(process.last_movement_at), "dd/MM/yyyy HH:mm", {
                      locale: ptBR,
                    })
                  : "—"
              }
            />
            <InfoCard
              title="Última consulta"
              value={
                process.last_history_sync_at
                  ? format(
                      new Date(process.last_history_sync_at),
                      "dd/MM/yyyy HH:mm",
                      { locale: ptBR }
                    )
                  : "—"
              }
            />
          </div>

          <Card className="rounded-2xl border-border/80 shadow-soft">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Dados do processo
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info label="Assunto" value={process.subject || "—"} />
              <Info label="Tipo" value={process.process_type || "—"} />
              <Info label="Instância" value={process.court_level || "—"} />
              <Info label="Comarca" value={process.jurisdiction || "—"} />
              <Info label="UF" value={process.state || "—"} />
              <Info label="Sigilo" value={process.confidentiality} />
              <div className="sm:col-span-2">
                <Info
                  label="Descrição"
                  value={process.description || "Sem descrição"}
                />
              </div>
              {process.notes ? (
                <div className="sm:col-span-2">
                  <Info label="Observações" value={process.notes} />
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Movimentações manuais e importadas do DataJud/CNJ.
            </p>
            <SyncProcessHistoryButton
              processId={process.id}
              disabled={!canSyncHistory}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {movements.length === 0 ? (
                <EmptyState text="Nenhuma movimentação registrada. Use “Atualizar histórico” para consultar o DataJud." />
              ) : (
                movements.map((movement) => (
                  <Card
                    key={movement.id}
                    className="rounded-2xl border-border/80 shadow-soft"
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <CardTitle className="text-base font-semibold">
                          {movement.title}
                        </CardTitle>
                        {movement.is_relevant ? (
                          <Badge>Relevante</Badge>
                        ) : null}
                      </div>
                      <CardDescription>
                        {format(
                          new Date(movement.movement_date),
                          "dd/MM/yyyy HH:mm",
                          { locale: ptBR }
                        )}{" "}
                        · {movement.source}
                      </CardDescription>
                    </CardHeader>
                    {movement.description ? (
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          {movement.description}
                        </p>
                      </CardContent>
                    ) : null}
                  </Card>
                ))
              )}
            </div>
            <AddMovementForm processId={process.id} />
          </div>
        </TabsContent>

        <TabsContent value="partes" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {parties.length === 0 ? (
                <EmptyState text="Nenhuma parte cadastrada." />
              ) : (
                parties.map((party) => (
                  <Card
                    key={party.id}
                    className="rounded-2xl border-border/80 shadow-soft"
                  >
                    <CardContent className="flex items-start justify-between gap-3 pt-6">
                      <div>
                        <p className="font-semibold text-foreground">
                          {party.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {PARTY_TYPE_LABELS[party.party_type]} ·{" "}
                          {party.person_type === "fisica"
                            ? "Pessoa física"
                            : "Pessoa jurídica"}
                        </p>
                        {party.cpf_cnpj ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {party.cpf_cnpj}
                          </p>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
            <AddPartyForm processId={process.id} />
          </div>
        </TabsContent>

        <TabsContent value="prazos" className="space-y-4">
          <div className="flex justify-end">
            <Link
              href={`/agenda/novo?processId=${process.id}`}
              className={cn(buttonVariants({ variant: "outline" }), "rounded-xl")}
            >
              Novo prazo
            </Link>
          </div>
          {events.length === 0 ? (
            <EmptyState text="Nenhum prazo vinculado a este processo." />
          ) : (
            <ul className="space-y-2">
              {events.map((event) => (
                <li key={event.id}>
                  <Link
                    href={`/agenda/${event.id}`}
                    className="flex items-center justify-between rounded-xl border border-border/80 px-4 py-3 hover:bg-muted/70"
                  >
                    <div>
                      <p className="font-medium text-foreground">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {EVENT_TYPE_LABELS[event.event_type]} ·{" "}
                        {format(new Date(event.start_at), "dd/MM/yyyy HH:mm", {
                          locale: ptBR,
                        })}
                      </p>
                    </div>
                    <Badge
                      variant={
                        event.status === "vencido" ? "destructive" : "outline"
                      }
                    >
                      {EVENT_STATUS_LABELS[event.status]}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="documentos" className="space-y-4">
          <RelatedDocumentsList
            documents={documents}
            uploadHref={`/documentos/novo?processId=${process.id}`}
            emptyLabel="Nenhum documento vinculado a este processo."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoCard({ title, value }: { title: string; value: string }) {
  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-xl font-bold">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
