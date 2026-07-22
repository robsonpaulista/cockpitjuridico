import Link from "next/link";
import { notFound } from "next/navigation";
import { formatCnpj, formatOab } from "@/lib/formatting/documents";
import {
  getOfficeById,
  listLawyersByOffice,
} from "@/modules/offices/queries/offices";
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
  params: Promise<{ id: string }>;
};

export default async function EscritorioDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const office = await getOfficeById(id);

  if (!office) {
    notFound();
  }

  const lawyers = await listLawyersByOffice(office.id);

  return (
    <div>
      <PageHeader
        title={office.trade_name || office.legal_name}
        description={office.legal_name}
        actions={
          <Link
            href={`/escritorios/${office.id}/editar`}
            className={buttonVariants({ size: "lg" })}
          >
            Editar
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/80 shadow-soft lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Dados gerais</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info label="CNPJ" value={office.cnpj ? formatCnpj(office.cnpj) : "—"} />
            <Info label="E-mail" value={office.email || "—"} />
            <Info label="Telefone" value={office.phone || "—"} />
            <Info label="WhatsApp" value={office.whatsapp || "—"} />
            <Info label="Site" value={office.website || "—"} />
            <Info
              label="Local"
              value={
                [office.city, office.state].filter(Boolean).join("/") || "—"
              }
            />
            <Info label="Contato" value={office.contact_name || "—"} />
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <Badge
                variant={office.status === "active" ? "default" : "outline"}
                className="mt-1"
              >
                {office.status === "active" ? "Ativo" : "Inativo"}
              </Badge>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">Áreas</p>
              <p className="mt-1 text-sm text-foreground">
                {office.areas.length ? office.areas.join(", ") : "—"}
              </p>
            </div>
            {office.notes ? (
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Observações</p>
                <p className="mt-1 text-sm text-foreground">{office.notes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Indicadores</CardTitle>
            <CardDescription>
              Métricas completas nas fases de processos e financeiro.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Advogados vinculados: {lawyers.length}</p>
            <p>Processos ativos: —</p>
            <p>Prazos vencidos: —</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4 rounded-2xl border-border/80 shadow-soft">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">
              Advogados vinculados
            </CardTitle>
            <CardDescription>{lawyers.length} registro(s)</CardDescription>
          </div>
          <Link
            href={`/advogados/novo?officeId=${office.id}`}
            className={cn(buttonVariants({ variant: "outline" }), "rounded-xl")}
          >
            Adicionar
          </Link>
        </CardHeader>
        <CardContent>
          {lawyers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
              Nenhum advogado vinculado.
            </div>
          ) : (
            <ul className="space-y-2">
              {lawyers.map((lawyer) => (
                <li key={lawyer.id}>
                  <Link
                    href={`/advogados/${lawyer.id}`}
                    className="flex items-center justify-between rounded-xl border border-border/80 px-4 py-3 hover:bg-muted/70"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {lawyer.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatOab(
                          lawyer.oab_number ?? "",
                          lawyer.oab_state ?? ""
                        )}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {lawyer.lawyer_type === "interno" ? "Interno" : "Externo"}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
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
