import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getDocumentById } from "@/modules/documents/queries/documents";
import { DocumentActions } from "@/modules/documents/components/document-actions";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
} from "@/modules/documents/types";
import { formatFileSize } from "@/modules/documents/utils/mappers";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { isLegalAdmin } from "@/lib/permissions/roles";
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

export default async function DocumentoDetalhePage({ params }: PageProps) {
  const { id } = await params;
  const [document, profile] = await Promise.all([
    getDocumentById(id),
    getCurrentProfile(),
  ]);

  if (!document) {
    notFound();
  }

  const canDelete = profile ? isLegalAdmin(profile.role) || profile.role === "gestor_juridico" : false;

  return (
    <div>
      <PageHeader
        title={document.title}
        description={document.file_name}
        actions={
          <Link
            href={`/documentos/${document.id}/editar`}
            className={buttonVariants({ size: "lg" })}
          >
            Editar
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Badge>{DOCUMENT_CATEGORY_LABELS[document.category]}</Badge>
        <Badge variant="outline">
          {DOCUMENT_VISIBILITY_LABELS[document.visibility]}
        </Badge>
        <Badge variant="secondary">{formatFileSize(document.file_size)}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/80 shadow-soft lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info label="Tipo MIME" value={document.mime_type} />
            <Info
              label="Enviado em"
              value={format(new Date(document.created_at), "dd/MM/yyyy HH:mm", {
                locale: ptBR,
              })}
            />
            <Info
              label="Processo"
              value={document.process?.title || "—"}
            />
            <Info
              label="Contrato"
              value={document.contract?.title || "—"}
            />
            <Info
              label="Escritório"
              value={
                document.office?.trade_name ||
                document.office?.legal_name ||
                "—"
              }
            />
            <Info
              label="Tags"
              value={document.tags.length ? document.tags.join(", ") : "—"}
            />
            {document.description ? (
              <div className="sm:col-span-2">
                <Info label="Descrição" value={document.description} />
              </div>
            ) : null}
            {document.process ? (
              <Link
                href={`/processos/${document.process.id}`}
                className="text-sm text-primary hover:underline"
              >
                Abrir processo
              </Link>
            ) : null}
            {document.contract ? (
              <Link
                href={`/contratos/${document.contract.id}`}
                className="text-sm text-primary hover:underline"
              >
                Abrir contrato
              </Link>
            ) : null}
          </CardContent>
        </Card>

        <DocumentActions documentId={document.id} canDelete={canDelete} />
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
