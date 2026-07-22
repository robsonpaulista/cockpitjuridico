"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  runIntegrationSyncAction,
  setIntegrationStatusAction,
  upsertIntegrationAction,
} from "@/modules/integrations/actions/integrations";
import {
  INTEGRATION_STATUS_LABELS,
  PROVIDER_CATALOG,
  type Integration,
  type IntegrationProvider,
  type IntegrationStatus,
} from "@/modules/integrations/types";
import { Badge } from "@/components/ui/badge";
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

type IntegrationsManagerProps = {
  integrations: Integration[];
  canManage: boolean;
};

export function IntegrationsManager({
  integrations,
  canManage,
}: IntegrationsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [provider, setProvider] = useState<IntegrationProvider>("datajud");
  const catalog = useMemo(
    () => PROVIDER_CATALOG.find((item) => item.provider === provider)!,
    [provider]
  );
  const existing = integrations.find((item) => item.provider === provider);

  const [displayName, setDisplayName] = useState(
    existing?.display_name ?? catalog.name
  );
  const [status, setStatus] = useState<IntegrationStatus>(
    existing?.status ?? "pending"
  );
  const [config, setConfig] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of catalog.configFields) {
      if (field.secret) continue;
      const value = existing?.config[field.key];
      if (typeof value === "string" && value) {
        initial[field.key] = value;
      } else if (field.key === "apiUrl" && provider === "datajud") {
        initial[field.key] = field.placeholder ?? "";
      } else {
        initial[field.key] = "";
      }
    }
    return initial;
  });
  const [secrets, setSecrets] = useState<Record<string, string>>({});

  function selectProvider(next: IntegrationProvider) {
    const nextCatalog = PROVIDER_CATALOG.find((item) => item.provider === next)!;
    const nextExisting = integrations.find((item) => item.provider === next);
    setProvider(next);
    setDisplayName(nextExisting?.display_name ?? nextCatalog.name);
    setStatus(nextExisting?.status ?? "pending");
    const nextConfig: Record<string, string> = {};
    for (const field of nextCatalog.configFields) {
      if (field.secret) continue;
      const value = nextExisting?.config[field.key];
      if (typeof value === "string" && value) {
        nextConfig[field.key] = value;
      } else if (field.key === "apiUrl" && next === "datajud") {
        nextConfig[field.key] =
          field.placeholder ?? "https://api-publica.datajud.cnj.jus.br";
      } else {
        nextConfig[field.key] = "";
      }
    }
    setConfig(nextConfig);
    setSecrets({});
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="rounded-2xl border-border/80 shadow-soft lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Configurar integração
          </CardTitle>
          <CardDescription>
            Escolha o provedor abaixo. Segredos são criptografados com
            ENCRYPTION_KEY.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 md:col-span-2">
            <Label>Provedor</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {PROVIDER_CATALOG.map((item) => {
                const selected = provider === item.provider;
                const configured = integrations.some(
                  (integration) => integration.provider === item.provider
                );
                return (
                  <button
                    key={item.provider}
                    type="button"
                    disabled={!canManage}
                    onClick={() => selectProvider(item.provider)}
                    className={`rounded-xl border px-3 py-3 text-left transition-colors ${
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border/80 hover:border-border hover:bg-muted/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      {configured ? (
                        <Badge variant="secondary">Salvo</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayName">Nome</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-11 rounded-xl"
              disabled={!canManage}
            />
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value) setStatus(value as IntegrationStatus);
              }}
              disabled={!canManage}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["pending", "active", "disabled"] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {INTEGRATION_STATUS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {catalog.configFields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>{field.label}</Label>
              <Input
                id={field.key}
                type={field.secret ? "password" : "text"}
                value={
                  field.secret
                    ? secrets[field.key] ?? ""
                    : config[field.key] ?? ""
                }
                placeholder={
                  field.secret && existing?.has_secrets
                    ? "•••••••• (mantém o atual se vazio)"
                    : field.placeholder
                }
                onChange={(e) => {
                  if (field.secret) {
                    setSecrets((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }));
                  } else {
                    setConfig((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }));
                  }
                }}
                className="h-11 rounded-xl"
                disabled={!canManage}
              />
            </div>
          ))}
        </CardContent>
        {canManage ? (
          <CardFooter className="flex flex-wrap justify-end gap-2">
            {existing ? (
              <Button
                type="button"
                variant="outline" size="lg"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const result = await runIntegrationSyncAction(existing.id);
                    if (!result.success) {
                      toast.error(result.error);
                      return;
                    }
                    toast.success(result.message);
                    router.refresh();
                  });
                }}
              >
                Sincronizar agora
              </Button>
            ) : null}
            <Button
              type="button" size="lg"
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  const result = await upsertIntegrationAction({
                    provider,
                    displayName,
                    status,
                    config,
                    secrets,
                  });
                  if (!result.success) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success(result.message);
                  router.refresh();
                });
              }}
            >
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Ativas</CardTitle>
          <CardDescription>{integrations.length} configurada(s)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {integrations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma integração ainda.</p>
          ) : (
            integrations.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-border/80 px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {item.display_name}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.provider}</p>
                  </div>
                  <Badge
                    variant={
                      item.status === "error"
                        ? "destructive"
                        : item.status === "active"
                          ? "default"
                          : "outline"
                    }
                  >
                    {INTEGRATION_STATUS_LABELS[item.status]}
                  </Badge>
                </div>
                {canManage && item.status !== "disabled" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 rounded-lg"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        const result = await setIntegrationStatusAction({
                          id: item.id,
                          status: "disabled",
                        });
                        if (!result.success) {
                          toast.error(result.error);
                          return;
                        }
                        toast.success(result.message);
                        router.refresh();
                      });
                    }}
                  >
                    Desativar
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
