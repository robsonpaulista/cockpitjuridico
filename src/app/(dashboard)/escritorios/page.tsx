import Link from "next/link";
import { formatCnpj } from "@/lib/formatting/documents";
import { hasSupabaseConfig } from "@/lib/env";
import { listOffices } from "@/modules/offices/queries/offices";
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

export default async function EscritoriosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const offices = await listOffices(params.q);

  return (
    <div>
      <PageHeader
        title="Escritórios"
        description="Cadastro e acompanhamento de escritórios de advocacia."
        actions={
          <Link
            href="/escritorios/novo"
            className={buttonVariants({ size: "lg" })}
          >
            Novo escritório
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Supabase ainda não configurado. A listagem ficará vazia até aplicar
            a migration da Fase 3 e as variáveis de ambiente.
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Escritórios cadastrados
          </CardTitle>
          <CardDescription>
            {offices.length} registro(s)
            {params.q ? ` para “${params.q}”` : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {offices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum escritório encontrado.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>CNPJ</TableHead>
                      <TableHead>Cidade/UF</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {offices.map((office) => (
                      <TableRow key={office.id}>
                        <TableCell>
                          <Link
                            href={`/escritorios/${office.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {office.trade_name || office.legal_name}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {office.legal_name}
                          </p>
                        </TableCell>
                        <TableCell>
                          {office.cnpj ? formatCnpj(office.cnpj) : "—"}
                        </TableCell>
                        <TableCell>
                          {[office.city, office.state].filter(Boolean).join("/") ||
                            "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              office.status === "active" ? "default" : "outline"
                            }
                          >
                            {office.status === "active" ? "Ativo" : "Inativo"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 md:hidden">
                {offices.map((office) => (
                  <Link
                    key={office.id}
                    href={`/escritorios/${office.id}`}
                    className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-foreground">
                      {office.trade_name || office.legal_name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {office.cnpj ? formatCnpj(office.cnpj) : "Sem CNPJ"}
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
