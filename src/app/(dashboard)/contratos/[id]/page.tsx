import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { isLegalAdmin } from "@/lib/permissions/roles";
import { hasSupabaseConfig } from "@/lib/env";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  getContractById,
  listContractAmendments,
  listContractObligations,
  listContractProcesses,
} from "@/modules/contracts/queries/contracts";
import {
  AMENDMENT_TYPE_LABELS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  FEE_MODEL_LABELS,
  OBLIGATION_STATUS_LABELS,
} from "@/modules/contracts/types";
import {
  AddAmendmentForm,
  AddObligationForm,
  LinkProcessForm,
} from "@/modules/contracts/components/contract-side-forms";
import { DeleteContractButton } from "@/modules/contracts/components/delete-contract-button";
import { listProcesses } from "@/modules/processes/queries/processes";
import { listDocumentsByContract } from "@/modules/documents/queries/documents";
import { RelatedDocumentsList } from "@/modules/documents/components/related-documents-list";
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

export default async function ContratoDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const contract = await getContractById(id);

  if (!contract) {
    notFound();
  }

  const [amendments, obligations, links, processes, documents, profile] =
    await Promise.all([
      listContractAmendments(contract.id),
      listContractObligations(contract.id),
      listContractProcesses(contract.id),
      listProcesses(),
      listDocumentsByContract(contract.id),
      hasSupabaseConfig() ? getCurrentProfile() : Promise.resolve(null),
    ]);

  const canDelete = profile ? isLegalAdmin(profile.role) : false;

  return (
    <div>
      <PageHeader
        title={contract.title}
        description={`${contract.contract_number} · ${CONTRACT_TYPE_LABELS[contract.contract_type]}`}
        actions={
          <>
            <Link
              href={`/contratos/${contract.id}/editar`}
              className={buttonVariants({ size: "lg" })}
            >
              Editar
            </Link>
            {canDelete ? (
              <DeleteContractButton
                contractId={contract.id}
                contractNumber={contract.contract_number}
                title={contract.title}
              />
            ) : null}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Badge
          variant={
            contract.status === "proximo_vencimento"
              ? "destructive"
              : "default"
          }
        >
          {CONTRACT_STATUS_LABELS[contract.status]}
        </Badge>
        <Badge variant="secondary">
          {FEE_MODEL_LABELS[contract.fee_model]}
        </Badge>
      </div>

      <Tabs defaultValue="visao-geral">
        <TabsList className="mb-4 flex h-auto flex-wrap gap-1 rounded-xl bg-muted p-1">
          <TabsTrigger value="visao-geral" className="rounded-lg">
            Visão geral
          </TabsTrigger>
          <TabsTrigger value="processos" className="rounded-lg">
            Processos
          </TabsTrigger>
          <TabsTrigger value="aditivos" className="rounded-lg">
            Aditivos
          </TabsTrigger>
          <TabsTrigger value="obrigacoes" className="rounded-lg">
            Obrigações
          </TabsTrigger>
          <TabsTrigger value="documentos" className="rounded-lg">
            Documentos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <InfoCard
              title="Mensalidade"
              value={
                contract.monthly_value !== null
                  ? formatCurrencyBRL(contract.monthly_value)
                  : "—"
              }
            />
            <InfoCard
              title="Valor estimado"
              value={
                contract.estimated_total_value !== null
                  ? formatCurrencyBRL(contract.estimated_total_value)
                  : "—"
              }
            />
            <InfoCard
              title="Início"
              value={
                contract.starts_at
                  ? format(new Date(contract.starts_at), "dd/MM/yyyy", {
                      locale: ptBR,
                    })
                  : "—"
              }
            />
            <InfoCard
              title="Término"
              value={
                contract.ends_at
                  ? format(new Date(contract.ends_at), "dd/MM/yyyy", {
                      locale: ptBR,
                    })
                  : "—"
              }
              highlight={contract.status === "proximo_vencimento"}
            />
          </div>

          <Card className="rounded-2xl border-border/80 shadow-soft">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Dados do contrato
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info
                label="Escritório"
                value={
                  contract.office?.trade_name ||
                  contract.office?.legal_name ||
                  noteValue(contract.notes, "Escritório/contratado:") ||
                  "—"
                }
              />
              <Info
                label="Advogado"
                value={contract.lawyer?.full_name || "—"}
              />
              <Info
                label="Contratantes"
                value={noteValue(contract.notes, "Contratantes:") || "—"}
              />
              <Info label="Área" value={contract.legal_area || "—"} />
              <Info
                label="Renovação automática"
                value={contract.auto_renew ? "Sim" : "Não"}
              />
              <div className="sm:col-span-2">
                <Info label="Objeto" value={contract.object || "—"} />
              </div>
              <div className="sm:col-span-2">
                <Info label="Escopo" value={contract.scope || "—"} />
              </div>
              {contract.notes ? (
                <div className="sm:col-span-2">
                  <Info label="Observações" value={contract.notes} />
                </div>
              ) : null}
              {contract.closure_reason ? (
                <div className="sm:col-span-2">
                  <Info
                    label="Motivo do encerramento"
                    value={contract.closure_reason}
                  />
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="processos" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {links.length === 0 ? (
                <EmptyState text="Nenhum processo vinculado." />
              ) : (
                links.map((link) => (
                  <Card
                    key={link.id}
                    className="rounded-2xl border-border/80 shadow-soft"
                  >
                    <CardContent className="pt-6">
                      {link.process ? (
                        <Link
                          href={`/processos/${link.process.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {link.process.title}
                        </Link>
                      ) : (
                        <p className="font-semibold">Processo</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {link.process?.process_number || "Sem número"}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
            <LinkProcessForm contractId={contract.id} processes={processes} />
          </div>
        </TabsContent>

        <TabsContent value="aditivos" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {amendments.length === 0 ? (
                <EmptyState text="Nenhum aditivo registrado." />
              ) : (
                amendments.map((amendment) => (
                  <Card
                    key={amendment.id}
                    className="rounded-2xl border-border/80 shadow-soft"
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold">
                        Aditivo {amendment.amendment_number}
                      </CardTitle>
                      <CardDescription>
                        {AMENDMENT_TYPE_LABELS[amendment.amendment_type]}
                        {amendment.new_end_date
                          ? ` · novo término ${format(
                              new Date(amendment.new_end_date),
                              "dd/MM/yyyy",
                              { locale: ptBR }
                            )}`
                          : ""}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        {amendment.description}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
            <AddAmendmentForm contractId={contract.id} />
          </div>
        </TabsContent>

        <TabsContent value="obrigacoes" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {obligations.length === 0 ? (
                <EmptyState text="Nenhuma obrigação cadastrada." />
              ) : (
                obligations.map((obligation) => (
                  <Card
                    key={obligation.id}
                    className="rounded-2xl border-border/80 shadow-soft"
                  >
                    <CardContent className="flex items-start justify-between gap-3 pt-6">
                      <div>
                        <p className="font-semibold text-foreground">
                          {obligation.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {obligation.due_at
                            ? format(new Date(obligation.due_at), "dd/MM/yyyy", {
                                locale: ptBR,
                              })
                            : "Sem vencimento"}
                        </p>
                      </div>
                      <Badge variant="outline">
                        {OBLIGATION_STATUS_LABELS[obligation.status]}
                      </Badge>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
            <AddObligationForm contractId={contract.id} />
          </div>
        </TabsContent>

        <TabsContent value="documentos" className="space-y-4">
          <RelatedDocumentsList
            documents={documents}
            uploadHref={`/documentos/novo?contractId=${contract.id}`}
            emptyLabel="Nenhum documento vinculado a este contrato."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoCard({
  title,
  value,
  highlight,
}: {
  title: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <Card
      className={cn(
        "rounded-2xl border-border/80 shadow-soft",
        highlight && "border-amber-300"
      )}
    >
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle
          className={cn(
            "text-xl font-bold",
            highlight && "text-amber-700"
          )}
        >
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

function noteValue(notes: string | null | undefined, prefix: string): string | null {
  if (!notes) return null;
  const line = notes
    .split("\n")
    .map((item) => item.trim())
    .find((item) => item.toLowerCase().startsWith(prefix.toLowerCase()));
  if (!line) return null;
  const value = line.slice(prefix.length).trim();
  return value || null;
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-foreground whitespace-pre-wrap">
        {value}
      </p>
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
