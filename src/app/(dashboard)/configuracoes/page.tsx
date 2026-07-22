import Link from "next/link";
import { hasSupabaseConfig } from "@/lib/env";
import { isLegalAdmin } from "@/lib/permissions/roles";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { getMyNotificationPreferences } from "@/modules/notifications/queries/notifications";
import { NotificationPreferencesForm } from "@/modules/notifications/components/notification-preferences-form";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
} from "@/modules/notifications/types";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function ConfiguracoesPage() {
  const profile = await getCurrentProfile();
  const preferences = await getMyNotificationPreferences();

  const formPreferences =
    preferences ??
    (profile
      ? {
          user_id: profile.id,
          organization_id: profile.organization_id,
          ...DEFAULT_NOTIFICATION_PREFERENCES,
          updated_at: new Date().toISOString(),
        }
      : {
          user_id: "local",
          organization_id: "local",
          ...DEFAULT_NOTIFICATION_PREFERENCES,
          updated_at: new Date().toISOString(),
        });

  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Preferências pessoais e alertas da operação."
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Preferências serão persistidas após configurar o Supabase.
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NotificationPreferencesForm preferences={formPreferences} />
        </div>

        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Automações</CardTitle>
            <CardDescription>
              Cron diário em <code>/api/cron/notifications</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Gera alertas de prazos vencidos/próximos, contratos a vencer e
              pagamentos vencidos, respeitando preferências.
            </p>
            <p>
              Protegido por <code>CRON_SECRET</code> e exige{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code>.
            </p>
            {profile && isLegalAdmin(profile.role) ? (
              <Link
                href="/notificacoes"
                className={cn(buttonVariants({ variant: "outline" }), "rounded-xl")}
              >
                Ver inbox
              </Link>
            ) : (
              <Link
                href="/notificacoes"
                className="text-sm font-medium text-primary hover:underline"
              >
                Abrir notificações
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
