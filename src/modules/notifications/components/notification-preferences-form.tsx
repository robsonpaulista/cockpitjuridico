"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateNotificationPreferencesAction } from "@/modules/notifications/actions/notifications";
import type { NotificationPreferences } from "@/modules/notifications/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PreferencesFormProps = {
  preferences: NotificationPreferences;
};

type ToggleKey =
  | "inAppEnabled"
  | "emailEnabled"
  | "prazoVencido"
  | "prazoProximo"
  | "contratoVencendo"
  | "pagamentoVencido"
  | "documentoNovo"
  | "sistema";

export function NotificationPreferencesForm({
  preferences,
}: PreferencesFormProps) {
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState({
    inAppEnabled: preferences.in_app_enabled,
    emailEnabled: preferences.email_enabled,
    prazoVencido: preferences.prazo_vencido,
    prazoProximo: preferences.prazo_proximo,
    contratoVencendo: preferences.contrato_vencendo,
    pagamentoVencido: preferences.pagamento_vencido,
    documentoNovo: preferences.documento_novo,
    sistema: preferences.sistema,
  });

  function toggle(key: ToggleKey) {
    setValues((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Preferências de notificação
        </CardTitle>
        <CardDescription>
          Controle alertas in-app. E-mail fica preparado para a Fase 11.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ToggleRow
          label="Notificações in-app"
          checked={values.inAppEnabled}
          onClick={() => toggle("inAppEnabled")}
        />
        <ToggleRow
          label="E-mail (em breve)"
          checked={values.emailEnabled}
          onClick={() => toggle("emailEnabled")}
        />
        <div className="my-2 border-t border-border/60" />
        <ToggleRow
          label="Prazos vencidos"
          checked={values.prazoVencido}
          onClick={() => toggle("prazoVencido")}
        />
        <ToggleRow
          label="Prazos próximos (7 dias)"
          checked={values.prazoProximo}
          onClick={() => toggle("prazoProximo")}
        />
        <ToggleRow
          label="Contratos a vencer"
          checked={values.contratoVencendo}
          onClick={() => toggle("contratoVencendo")}
        />
        <ToggleRow
          label="Pagamentos vencidos"
          checked={values.pagamentoVencido}
          onClick={() => toggle("pagamentoVencido")}
        />
        <ToggleRow
          label="Novos documentos"
          checked={values.documentoNovo}
          onClick={() => toggle("documentoNovo")}
        />
        <ToggleRow
          label="Avisos do sistema"
          checked={values.sistema}
          onClick={() => toggle("sistema")}
        />
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          type="button" size="lg"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              const result = await updateNotificationPreferencesAction(values);
              if (!result.success) {
                toast.error(result.error);
                return;
              }
              toast.success(result.message);
            });
          }}
        >
          {isPending ? "Salvando..." : "Salvar preferências"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ToggleRow({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-xl border border-border/80 px-3 py-2.5 text-left hover:bg-muted/70"
    >
      <Label className="pointer-events-none text-sm font-medium text-foreground">
        {label}
      </Label>
      <span
        className={cn(
          "relative h-6 w-11 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-stone-300"
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform",
            checked && "translate-x-5"
          )}
        />
      </span>
    </button>
  );
}
