"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/modules/notifications/actions/notifications";
import {
  NOTIFICATION_TYPE_LABELS,
  type AppNotification,
} from "@/modules/notifications/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type NotificationsListProps = {
  notifications: AppNotification[];
};

export function NotificationsList({ notifications }: NotificationsListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold">Inbox</CardTitle>
          <CardDescription>
            {unread} não lida(s) · {notifications.length} no total
          </CardDescription>
        </div>
        {unread > 0 ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            disabled={isPending}
            onClick={() => {
              startTransition(async () => {
                const result = await markAllNotificationsReadAction();
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                toast.success(result.message);
                router.refresh();
              });
            }}
          >
            Marcar todas como lidas
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
            Nenhuma notificação no momento.
          </div>
        ) : (
          <ul className="space-y-2">
            {notifications.map((notification) => {
              const unreadItem = !notification.read_at;
              const content = (
                <div
                  className={cn(
                    "rounded-xl border px-4 py-3",
                    unreadItem
                      ? "border-primary/20 bg-primary/5"
                      : "border-border/80 bg-white"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {notification.title}
                      </p>
                      {notification.body ? (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {notification.body}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs text-muted-foreground">
                        {NOTIFICATION_TYPE_LABELS[notification.notification_type]}{" "}
                        ·{" "}
                        {format(
                          new Date(notification.created_at),
                          "dd/MM/yyyy HH:mm",
                          { locale: ptBR }
                        )}
                      </p>
                    </div>
                    {unreadItem ? (
                      <Badge className="shrink-0">Nova</Badge>
                    ) : null}
                  </div>
                </div>
              );

              if (notification.href) {
                return (
                  <li key={notification.id}>
                    <Link
                      href={notification.href}
                      onClick={() => {
                        if (!unreadItem) return;
                        void markNotificationReadAction(notification.id);
                      }}
                    >
                      {content}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    className="w-full text-left"
                    onClick={() => {
                      if (!unreadItem) return;
                      startTransition(async () => {
                        await markNotificationReadAction(notification.id);
                        router.refresh();
                      });
                    }}
                  >
                    {content}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
