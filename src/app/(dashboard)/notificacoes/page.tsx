import Link from "next/link";
import { hasSupabaseConfig } from "@/lib/env";
import {
  countUnreadNotifications,
  listMyNotifications,
} from "@/modules/notifications/queries/notifications";
import { NotificationsList } from "@/modules/notifications/components/notifications-list";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function NotificacoesPage() {
  const [notifications, unread] = await Promise.all([
    listMyNotifications(100),
    countUnreadNotifications(),
  ]);

  return (
    <div>
      <PageHeader
        title="Notificações"
        description={`${unread} não lida(s). Alertas de prazos, contratos e financeiro.`}
        actions={
          <Link
            href="/configuracoes"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Preferências
          </Link>
        }
      />

      {!hasSupabaseConfig() ? (
        <Card className="mb-4 rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="pt-6 text-sm text-amber-900">
            Configure o Supabase e aplique a migration da Fase 10. O cron diário
            gera alertas automaticamente.
          </CardContent>
        </Card>
      ) : null}

      <NotificationsList notifications={notifications} />
    </div>
  );
}
