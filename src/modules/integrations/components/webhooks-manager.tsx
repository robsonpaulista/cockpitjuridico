"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createWebhookEndpointAction,
  deleteWebhookEndpointAction,
} from "@/modules/integrations/actions/integrations";
import type { WebhookEndpoint } from "@/modules/integrations/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type WebhooksManagerProps = {
  endpoints: WebhookEndpoint[];
  canManage: boolean;
};

export function WebhooksManager({
  endpoints,
  canManage,
}: WebhooksManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [direction, setDirection] = useState<"inbound" | "outbound">("inbound");
  const [targetUrl, setTargetUrl] = useState("");
  const [events, setEvents] = useState("process.updated,deadline.due");
  const [lastSecret, setLastSecret] = useState<string | null>(null);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="rounded-2xl border-border/80 shadow-soft lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Webhooks</CardTitle>
          <CardDescription>
            Inbound: <code>/api/webhooks/&#123;id&#125;</code> com header{" "}
            <code>x-webhook-secret</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="wh-name">Nome</Label>
            <Input
              id="wh-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 rounded-xl"
              disabled={!canManage}
            />
          </div>
          <div className="space-y-2">
            <Label>Direção</Label>
            <Select
              value={direction}
              onValueChange={(value) => {
                if (value === "inbound" || value === "outbound") {
                  setDirection(value);
                }
              }}
              disabled={!canManage}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inbound">Inbound</SelectItem>
                <SelectItem value="outbound">Outbound</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="wh-url">URL de destino (outbound)</Label>
            <Input
              id="wh-url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="https://..."
              disabled={!canManage || direction === "inbound"}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="wh-events">Eventos</Label>
            <Input
              id="wh-events"
              value={events}
              onChange={(e) => setEvents(e.target.value)}
              className="h-11 rounded-xl"
              disabled={!canManage}
            />
          </div>
          {lastSecret ? (
            <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Secret gerado (copie agora): <code>{lastSecret}</code>
            </div>
          ) : null}
        </CardContent>
        {canManage ? (
          <CardFooter className="justify-end">
            <Button
              type="button" size="lg"
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  const result = await createWebhookEndpointAction({
                    name,
                    direction,
                    targetUrl,
                    events,
                  });
                  if (!result.success) {
                    toast.error(result.error);
                    return;
                  }
                  setLastSecret(result.data.secret ?? null);
                  setName("");
                  toast.success(result.message);
                  router.refresh();
                });
              }}
            >
              Criar webhook
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Endpoints</CardTitle>
          <CardDescription>{endpoints.length} ativo(s)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {endpoints.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum webhook.</p>
          ) : (
            endpoints.map((endpoint) => (
              <div
                key={endpoint.id}
                className="rounded-xl border border-border/80 px-3 py-2.5"
              >
                <p className="text-sm font-medium text-foreground">
                  {endpoint.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {endpoint.direction} · {endpoint.events.join(", ") || "—"}
                </p>
                {endpoint.direction === "inbound" ? (
                  <p className="mt-1 break-all text-[11px] text-muted-foreground">
                    /api/webhooks/{endpoint.id}
                  </p>
                ) : null}
                {canManage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 rounded-lg text-destructive"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        const result = await deleteWebhookEndpointAction(
                          endpoint.id
                        );
                        if (!result.success) {
                          toast.error(result.error);
                          return;
                        }
                        toast.success(result.message);
                        router.refresh();
                      });
                    }}
                  >
                    Remover
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
