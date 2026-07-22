import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { listDocuments } from "@/modules/documents/queries/documents";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
} from "@/modules/documents/types";
import { formatFileSize } from "@/modules/documents/utils/mappers";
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
    category?: string;
    processId?: string;
    contractId?: string;
    q?: string;
  }>;
};

export default async function DocumentosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const documents = await listDocuments({
    category: params.category,
    processId: params.processId,
    contractId: params.contractId,
    q: params.q,
  });

  return (
    <div>
      <PageHeader
        title="Documentos"
        description="Armazenamento privado com controle de acesso e URLs assinadas."
        actions={
          <Link
            href="/documentos/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Enviar documento
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 8 para habilitar
            upload e download.
          </CardContent>
        </Card>
      ) : null}

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          <FilterChip
            href="/documentos"
            label="Todos"
            active={!params.category}
          />
          {Object.entries(DOCUMENT_CATEGORY_LABELS)
            .slice(0, 6)
            .map(([value, label]) => (
              <FilterChip
                key={value}
                href={`/documentos?category=${value}`}
                label={label}
                active={params.category === value}
              />
            ))}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Biblioteca de documentos
          </CardTitle>
          <CardDescription>{documents.length} arquivo(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum documento encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Vínculo</TableHead>
                      <TableHead>Tamanho</TableHead>
                      <TableHead>Enviado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>
                          <Link
                            href={`/documentos/${doc.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {doc.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {doc.file_name}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {DOCUMENT_CATEGORY_LABELS[doc.category]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {doc.process?.title ||
                            doc.contract?.title ||
                            "—"}
                        </TableCell>
                        <TableCell>{formatFileSize(doc.file_size)}</TableCell>
                        <TableCell>
                          {format(new Date(doc.created_at), "dd/MM/yyyy", {
                            locale: ptBR,
                          })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {documents.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/documentos/${doc.id}`}
                    className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-foreground">{doc.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {DOCUMENT_CATEGORY_LABELS[doc.category]} ·{" "}
                      {DOCUMENT_VISIBILITY_LABELS[doc.visibility]} ·{" "}
                      {formatFileSize(doc.file_size)}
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
