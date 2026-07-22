import { Suspense } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { formatCurrencyBRL } from "@/lib/formatting/process";
import { canAccessReports } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { getExecutiveReport } from "@/modules/reports/queries/reports";
import {
  getDetailReport,
  listReportAreaOptions,
} from "@/modules/reports/queries/detail-report";
import { ReportDetailTable } from "@/modules/reports/components/report-detail-table";
import { ReportExportMenu } from "@/modules/reports/components/report-export-menu";
import { ReportFiltersForm } from "@/modules/reports/components/report-filters-form";
import { buildReportRows } from "@/modules/reports/utils/build-report-rows";
import {
  REPORT_SECTION_LABELS,
  type ReportSection,
} from "@/modules/reports/types";
import { formatFileSize } from "@/modules/documents/utils/mappers";
import { PageHeader } from "@/components/shared/page-header";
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
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

type PageProps = {
  searchParams: Promise<{
    section?: string;
    gerar?: string;
    status?: string;
    risk?: string;
    area?: string;
    type?: string;
  }>;
};

const SECTIONS: ReportSection[] = [
  "resumo",
  "juridico",
  "prazos",
  "contratos",
  "financeiro",
  "documentos",
  "escritorios",
];

function formatReportValue(group: string, label: string, value: string): string {
  if (!value) return "—";
  if (label.toLowerCase().includes("volume (bytes)")) {
    const bytes = Number(value);
    return Number.isFinite(bytes) ? formatFileSize(bytes) : value;
  }
  if (
    group.toLowerCase().includes("indicadores") &&
    /despesa|mensalidade|vencidos|pend|provis|valor|acumulada/i.test(label) &&
    /^-?\d+(\.\d+)?$/.test(value)
  ) {
    return formatCurrencyBRL(Number(value));
  }
  if (/^-?\d+\.\d+$/.test(value)) {
    return formatCurrencyBRL(Number(value));
  }
  return value;
}

export default async function RelatoriosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const profile = await getCurrentProfile();
  const allowed = profile ? canAccessReports(profile.role) : true;

  if (!allowed) {
    return (
      <div>
        <PageHeader
          title="Relatórios"
          description="Acesso restrito a gestores e financeiro."
        />
        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Seu perfil não tem permissão para visualizar relatórios.
          </CardContent>
        </Card>
      </div>
    );
  }

  const section = (
    SECTIONS.includes(params.section as ReportSection)
      ? params.section
      : "resumo"
  ) as ReportSection;

  const filters = {
    status: params.status || undefined,
    risk: params.risk || undefined,
    area: params.area || undefined,
    type: params.type || undefined,
  };
  const generated = params.gerar === "1" && section !== "resumo";

  const report = await getExecutiveReport();
  const showFinancial = report.financial !== null;
  const summaryRows = buildReportRows(report, section);
  const areaOptions =
    section === "resumo" ? [] : await listReportAreaOptions(section);
  const detailReport = generated
    ? await getDetailReport(section, filters)
    : null;

  return (
    <div>
      <PageHeader
        title="Relatórios"
        description="Indicadores jurídicos, contratuais, financeiros e operacionais."
        actions={
          <Suspense
            fallback={
              <Button variant="outline" size="lg" disabled>
                <Download className="size-4" />
                Exportar
              </Button>
            }
          >
            <ReportExportMenu
              section={section}
              disabled={section !== "resumo" && !generated}
            />
          </Suspense>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase para carregar os dados reais dos relatórios.
          </CardContent>
        </Card>
      ) : null}

      <p className="mb-4 text-xs text-muted-foreground">
        Gerado em{" "}
        {format(new Date(report.generatedAt), "dd/MM/yyyy HH:mm", {
          locale: ptBR,
        })}
        {" · "}
        Use os filtros e Gerar relatório para listar os registros. Depois
        exporte em CSV, Excel ou PDF.
      </p>

      <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
        <CardContent className="flex flex-wrap gap-2 pt-6">
          {SECTIONS.filter(
            (item) => item !== "financeiro" || showFinancial
          ).map((item) => (
            <Link
              key={item}
              href={`/relatorios?section=${item}`}
              className={cn(
                "inline-flex items-center rounded-full px-4 py-2 text-xs font-medium transition-colors",
                section === item
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted"
              )}
            >
              {REPORT_SECTION_LABELS[item]}
            </Link>
          ))}
        </CardContent>
      </Card>

      {section === "resumo" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            title="Processos ativos"
            value={String(report.legal.active)}
            hint={`${report.legal.total} no total · ${report.legal.highRisk} risco alto`}
            href="/processos?status=abertos"
          />
          <SummaryCard
            title="Prazos vencidos"
            value={String(report.deadlines.overdue)}
            hint={`${report.deadlines.upcoming7} nos próximos 7 dias`}
            href="/agenda?view=vencidos"
            danger={report.deadlines.overdue > 0}
          />
          <SummaryCard
            title="Contratos a vencer"
            value={String(report.contracts.expiringSoon)}
            hint={`${report.contracts.active} ativos`}
            href="/contratos?expiring=1"
          />
          {report.financial ? (
            <SummaryCard
              title="Despesa do mês"
              value={formatCurrencyBRL(report.financial.monthExpense)}
              hint={`${report.financial.overdueCount} pagamento(s) vencido(s)`}
              href="/financeiro"
              danger={report.financial.overdueCount > 0}
            />
          ) : null}
          <SummaryCard
            title="Documentos"
            value={String(report.documents.total)}
            hint={formatFileSize(report.documents.totalSizeBytes)}
            href="/documentos"
          />
          <SummaryCard
            title="Escritórios / Advogados"
            value={`${report.offices.totalOffices} / ${report.offices.totalLawyers}`}
            hint="Rede de parceiros"
            href="/escritorios"
          />
        </div>
      ) : null}

      {section === "juridico" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Processos ativos"
            value={String(report.legal.active)}
            href="/processos?status=abertos"
          />
          <SummaryCard
            title="Total"
            value={String(report.legal.total)}
            href="/processos"
          />
          <SummaryCard
            title="Risco alto/crítico"
            value={String(report.legal.highRisk)}
            danger={report.legal.highRisk > 0}
          />
        </div>
      ) : null}

      {section === "prazos" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Vencidos"
            value={String(report.deadlines.overdue)}
            href="/agenda?view=vencidos"
            danger
          />
          <SummaryCard
            title="Próximos 7 dias"
            value={String(report.deadlines.upcoming7)}
            href="/agenda?view=proximos"
          />
          <SummaryCard
            title="Críticos"
            value={String(report.deadlines.critical)}
            href="/agenda"
          />
        </div>
      ) : null}

      {section === "contratos" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Contratos"
            value={String(report.contracts.total)}
            href="/contratos"
          />
          <SummaryCard
            title="Mensalidade acumulada"
            value={formatCurrencyBRL(report.contracts.monthlyValueTotal)}
          />
          <SummaryCard
            title="A vencer (30 dias)"
            value={String(report.contracts.expiringSoon)}
            href="/contratos?expiring=1"
          />
        </div>
      ) : null}

      {section === "financeiro" && report.financial ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Despesa do mês"
            value={formatCurrencyBRL(report.financial.monthExpense)}
            href="/financeiro"
          />
          <SummaryCard
            title="Vencidos"
            value={formatCurrencyBRL(report.financial.overdueAmount)}
            hint={`${report.financial.overdueCount} lançamento(s)`}
            href="/financeiro?overdue=1"
            danger
          />
          <SummaryCard
            title="Pendências"
            value={formatCurrencyBRL(report.financial.pendingAmount)}
          />
          <SummaryCard
            title="Provisões"
            value={formatCurrencyBRL(report.financial.provisionTotal)}
          />
        </div>
      ) : null}

      {section === "documentos" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <SummaryCard
            title="Total de arquivos"
            value={String(report.documents.total)}
            href="/documentos"
          />
          <SummaryCard
            title="Volume armazenado"
            value={formatFileSize(report.documents.totalSizeBytes)}
          />
        </div>
      ) : null}

      {section === "escritorios" ? (
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <SummaryCard
            title="Escritórios"
            value={String(report.offices.totalOffices)}
            href="/escritorios"
          />
          <SummaryCard
            title="Advogados"
            value={String(report.offices.totalLawyers)}
            href="/advogados"
          />
        </div>
      ) : null}

      {section !== "resumo" ? (
        <ReportFiltersForm
          key={`${section}-${params.gerar ?? "0"}-${params.status ?? ""}-${params.risk ?? ""}-${params.area ?? ""}-${params.type ?? ""}`}
          section={section}
          initial={filters}
          areaOptions={areaOptions}
        />
      ) : null}

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold">
              {section === "resumo"
                ? `Detalhamento — ${REPORT_SECTION_LABELS[section]}`
                : `Relatório — ${REPORT_SECTION_LABELS[section]}`}
            </CardTitle>
            <CardDescription>
              {section === "resumo"
                ? `${summaryRows.length} linha(s) do resumo executivo.`
                : generated && detailReport
                  ? `${detailReport.rows.length} registro(s) com os filtros atuais.`
                  : "Selecione os filtros e clique em Gerar relatório."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {section === "resumo" ? (
            summaryRows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
                Sem linhas para exibir nesta seção.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Seção</TableHead>
                      <TableHead>Grupo</TableHead>
                      <TableHead>Rótulo</TableHead>
                      <TableHead className="text-right">Quantidade</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summaryRows.map((row, index) => (
                      <TableRow
                        key={`${row.section}-${row.group}-${row.label}-${index}`}
                      >
                        <TableCell className="whitespace-nowrap">
                          {row.section}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {row.group}
                        </TableCell>
                        <TableCell>{row.label}</TableCell>
                        <TableCell className="text-right font-medium">
                          {row.quantity || "—"}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatReportValue(row.group, row.label, row.value)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          ) : !generated ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Escolha status, tipo/risco/área nos filtros acima e clique em{" "}
              <span className="font-medium text-foreground">
                Gerar relatório
              </span>{" "}
              para listar os registros.
            </div>
          ) : detailReport ? (
            <ReportDetailTable report={detailReport} />
          ) : (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Sem dados para esta seção.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  hint,
  href,
  danger,
}: {
  title: string;
  value: string;
  hint?: string;
  href?: string;
  danger?: boolean;
}) {
  const content = (
    <Card
      className={cn(
        "h-full rounded-2xl border-border/80 shadow-soft",
        danger && "border-red-200",
        href && "transition-shadow hover:shadow-md"
      )}
    >
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle
          className={cn("text-2xl font-bold", danger && "text-red-600")}
        >
          {value}
        </CardTitle>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardHeader>
    </Card>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
