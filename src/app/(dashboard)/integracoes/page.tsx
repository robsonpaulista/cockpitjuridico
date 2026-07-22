import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { hasSupabaseConfig } from "@/lib/env";
import { canManageIntegrations, isLegalAdmin } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import {
  listIntegrations,
  listSyncRuns,
  listWebhookEndpoints,
} from "@/modules/integrations/queries/integrations";
import { IntegrationsManager } from "@/modules/integrations/components/integrations-manager";
import { WebhooksManager } from "@/modules/integrations/components/webhooks-manager";
import { SYNC_STATUS_LABELS } from "@/modules/integrations/types";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function IntegracoesPage() {
  const profile = await getCurrentProfile();
  const canView =
    !profile ||
    canManageIntegrations(profile.role) ||
    isLegalAdmin(profile.role);
  const canManage = profile ? canManageIntegrations(profile.role) : true;

  if (profile && !canView) {
    return (
      <div>
        <PageHeader
          title="Integrações"
          description="Acesso restrito a administradores."
        />
        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Seu perfil não tem permissão para visualizar integrações.
          </CardContent>
        </Card>
      </div>
    );
  }

  const [integrations, syncRuns, webhooks] = await Promise.all([
    listIntegrations(),
    listSyncRuns(undefined, 12),
    listWebhookEndpoints(),
  ]);

  return (
    <div>
      <PageHeader
        title="Integrações"
        description="Gmail, e-mail, DataJud e webhooks — adapters prontos para ativação."
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure Supabase, ENCRYPTION_KEY e CRON_SECRET para persistir
            credenciais e rodar syncs.
          </CardContent>
        </Card>
      ) : null}

      {!canManage ? (
        <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Visualização liberada para admin jurídico. Alterações exigem
            superadmin.
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-6">
        <IntegrationsManager
          integrations={integrations}
          canManage={canManage}
        />
        <WebhooksManager endpoints={webhooks} canManage={canManage} />

        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Últimas sincronizações
            </CardTitle>
            <CardDescription>
              Cron a cada 6h em <code>/api/cron/integrations</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {syncRuns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
                Nenhuma execução registrada.
              </div>
            ) : (
              <ul className="space-y-2">
                {syncRuns.map((run) => (
                  <li
                    key={run.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/80 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm text-foreground">
                        {run.message || "Sync"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {format(new Date(run.started_at), "dd/MM/yyyy HH:mm", {
                          locale: ptBR,
                        })}{" "}
                        · {run.items_processed} item(ns)
                      </p>
                    </div>
                    <Badge
                      variant={
                        run.status === "failed"
                          ? "destructive"
                          : run.status === "success"
                            ? "default"
                            : "outline"
                      }
                    >
                      {SYNC_STATUS_LABELS[run.status]}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
