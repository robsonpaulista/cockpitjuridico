import Link from "next/link";
import { formatOab } from "@/lib/formatting/documents";
import { hasSupabaseConfig } from "@/lib/env";
import { listLawyers } from "@/modules/offices/queries/offices";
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
  searchParams: Promise<{ q?: string }>;
};

export default async function AdvogadosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const lawyers = await listLawyers(params.q);

  return (
    <div>
      <PageHeader
        title="Advogados"
        description="Advogados internos e externos vinculados à operação."
        actions={
          <Link
            href="/advogados/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Novo advogado
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase para carregar advogados reais.
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Advogados cadastrados
          </CardTitle>
          <CardDescription>{lawyers.length} registro(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {lawyers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum advogado encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>OAB</TableHead>
                      <TableHead>Escritório</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lawyers.map((lawyer) => (
                      <TableRow key={lawyer.id}>
                        <TableCell>
                          <Link
                            href={`/advogados/${lawyer.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {lawyer.full_name}
                          </Link>
                        </TableCell>
                        <TableCell>
                          {formatOab(
                            lawyer.oab_number ?? "",
                            lawyer.oab_state ?? ""
                          )}
                        </TableCell>
                        <TableCell>
                          {lawyer.office?.trade_name ||
                            lawyer.office?.legal_name ||
                            "—"}
                        </TableCell>
                        <TableCell>
                          {lawyer.lawyer_type === "interno"
                            ? "Interno"
                            : "Externo"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              lawyer.status === "active" ? "default" : "outline"
                            }
                          >
                            {lawyer.status === "active" ? "Ativo" : "Inativo"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {lawyers.map((lawyer) => (
                  <Link
                    key={lawyer.id}
                    href={`/advogados/${lawyer.id}`}
                    className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-foreground">
                      {lawyer.full_name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatOab(
                        lawyer.oab_number ?? "",
                        lawyer.oab_state ?? ""
                      )}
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
