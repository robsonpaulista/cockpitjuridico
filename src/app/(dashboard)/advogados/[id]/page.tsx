import Link from "next/link";
import { notFound } from "next/navigation";
import { formatOab } from "@/lib/formatting/documents";
import { getLawyerById } from "@/modules/offices/queries/offices";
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

export default async function AdvogadoDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const lawyer = await getLawyerById(id);

  if (!lawyer) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title={lawyer.full_name}
        description={
          lawyer.office?.trade_name ||
          lawyer.office?.legal_name ||
          "Sem escritório vinculado"
        }
        actions={
          <Link
            href={`/advogados/${lawyer.id}/editar`}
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
            <Info
              label="OAB"
              value={formatOab(lawyer.oab_number ?? "", lawyer.oab_state ?? "")}
            />
            <Info label="E-mail" value={lawyer.email || "—"} />
            <Info label="Telefone" value={lawyer.phone || "—"} />
            <Info label="WhatsApp" value={lawyer.whatsapp || "—"} />
            <Info
              label="Tipo"
              value={lawyer.lawyer_type === "interno" ? "Interno" : "Externo"}
            />
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <Badge
                variant={lawyer.status === "active" ? "default" : "outline"}
                className="mt-1"
              >
                {lawyer.status === "active" ? "Ativo" : "Inativo"}
              </Badge>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">Áreas</p>
              <p className="mt-1 text-sm text-foreground">
                {lawyer.areas.length ? lawyer.areas.join(", ") : "—"}
              </p>
            </div>
            {lawyer.notes ? (
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Observações</p>
                <p className="mt-1 text-sm text-foreground">{lawyer.notes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Vínculos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {lawyer.office ? (
              <Link
                href={`/escritorios/${lawyer.office.id}`}
                className="font-medium text-primary hover:underline"
              >
                {lawyer.office.trade_name || lawyer.office.legal_name}
              </Link>
            ) : (
              <p className="text-muted-foreground">Sem escritório</p>
            )}
            <p className="text-muted-foreground">
              Processos, prazos e audiências serão exibidos nas próximas fases.
            </p>
          </CardContent>
        </Card>
      </div>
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
