"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  approveFinancialEntryAction,
  markFinancialEntryPaidAction,
} from "@/modules/financial/actions/financial";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type FinancialActionsProps = {
  entryId: string;
  status: string;
};

export function FinancialActions({ entryId, status }: FinancialActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [paidAt, setPaidAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [paymentMethod, setPaymentMethod] = useState("");

  const canApprove = [
    "previsto",
    "aguardando_documento",
    "aguardando_aprovacao",
  ].includes(status);

  const canPay = ["aprovado", "vencido", "aguardando_aprovacao"].includes(
    status
  );

  if (status === "pago" || status === "cancelado") {
    return null;
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Ações</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canApprove ? (
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-xl"
            disabled={isPending}
            onClick={() => {
              startTransition(async () => {
                const result = await approveFinancialEntryAction({ entryId });
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                toast.success(result.message);
              });
            }}
          >
            Aprovar lançamento
          </Button>
        ) : null}

        {canPay ? (
          <div className="space-y-3 rounded-xl border border-border/80 p-3">
            <div className="space-y-2">
              <Label htmlFor="paidAt">Data do pagamento</Label>
              <Input
                id="paidAt"
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="paymentMethod">Forma de pagamento</Label>
              <Input
                id="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="h-11 rounded-xl"
                placeholder="PIX, TED, boleto..."
              />
            </div>
            <Button
              type="button"
              className="w-full rounded-xl"
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  const result = await markFinancialEntryPaidAction({
                    entryId,
                    paidAt,
                    paymentMethod,
                  });
                  if (!result.success) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success(result.message);
                });
              }}
            >
              Registrar pagamento
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
