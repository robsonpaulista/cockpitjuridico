import { redirect } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PageHeader } from "@/components/shared/page-header";
import { hasSupabaseConfig } from "@/lib/env";
import { isLegalAdmin } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { listAuditLogs } from "@/modules/audit/queries/audit-logs";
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
import { Badge } from "@/components/ui/badge";

const ACTION_LABELS: Record<string, string> = {
  "contract.delete": "Exclusão de contrato",
  "contract.value_change": "Alteração de valor",
  "event.complete": "Conclusão de prazo",
};

function summarizePayload(data: unknown): string {
  if (!data || typeof data !== "object") return "—";
  const record = data as Record<string, unknown>;
  if (typeof record.deletion_reason === "string") {
    return `Motivo: ${record.deletion_reason}`;
  }
  if (typeof record.contract_number === "string") {
    return `${record.contract_number}${
      typeof record.title === "string" ? ` · ${record.title}` : ""
    }`;
  }
  return JSON.stringify(record).slice(0, 120);
}

export default async function AuditoriaPage() {
  if (!hasSupabaseConfig()) {
    return (
      <div>
        <PageHeader
          title="Auditoria"
          description="Histórico de alterações e ações sensíveis."
        />
        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Configure o Supabase para visualizar os logs.
          </CardContent>
        </Card>
      </div>
    );
  }

  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!isLegalAdmin(profile.role)) redirect("/dashboard");

  const logs = await listAuditLogs(150);

  return (
    <div>
      <PageHeader
        title="Auditoria"
        description="Histórico de alterações e ações sensíveis da organização."
      />

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Eventos recentes
          </CardTitle>
          <CardDescription>
            Inclui exclusões de contrato, alterações de valor e outras ações
            auditadas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum evento de auditoria registrado ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {format(new Date(log.created_at), "dd/MM/yyyy HH:mm", {
                        locale: ptBR,
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </Badge>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {log.entity_type}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {log.actor_name ?? "Sistema"}
                    </TableCell>
                    <TableCell className="max-w-md text-sm text-stone-700">
                      {summarizePayload(log.old_data)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
