import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { LegalDocument } from "@/modules/documents/types";
import {
  DOCUMENT_CATEGORY_LABELS,
} from "@/modules/documents/types";
import { formatFileSize } from "@/modules/documents/utils/mappers";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type RelatedDocumentsProps = {
  documents: LegalDocument[];
  uploadHref: string;
  emptyLabel?: string;
};

export function RelatedDocumentsList({
  documents,
  uploadHref,
  emptyLabel = "Nenhum documento vinculado.",
}: RelatedDocumentsProps) {
  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base font-semibold">Documentos</CardTitle>
          <CardDescription>{documents.length} arquivo(s).</CardDescription>
        </div>
        <Link
          href={uploadHref}
          className={cn(buttonVariants({ size: "sm" }), "rounded-xl")}
        >
          Enviar
        </Link>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
            {emptyLabel}
          </div>
        ) : (
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/documentos/${doc.id}`}
                  className="block rounded-xl border border-border/80 px-3 py-2.5 hover:bg-muted/70"
                >
                  <p className="text-sm font-medium text-foreground">
                    {doc.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {DOCUMENT_CATEGORY_LABELS[doc.category]} ·{" "}
                    {formatFileSize(doc.file_size)} ·{" "}
                    {format(new Date(doc.created_at), "dd/MM/yyyy", {
                      locale: ptBR,
                    })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
