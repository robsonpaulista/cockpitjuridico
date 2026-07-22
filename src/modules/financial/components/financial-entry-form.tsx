"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createFinancialEntryAction,
  updateFinancialEntryAction,
} from "@/modules/financial/actions/financial";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
  type FinancialEntry,
  type FinancialEntryStatus,
  type FinancialEntryType,
} from "@/modules/financial/types";
import type { Contract } from "@/modules/contracts/types";
import type { LegalProcess } from "@/modules/processes/types";
import type { Office, Lawyer } from "@/types/office";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type FinancialEntryFormProps = {
  entry?: FinancialEntry;
  contracts: Contract[];
  processes: LegalProcess[];
  offices: Office[];
  lawyers: Lawyer[];
};

export function FinancialEntryForm({
  entry,
  contracts,
  processes,
  offices,
  lawyers,
}: FinancialEntryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [entryType, setEntryType] = useState<FinancialEntryType>(
    entry?.entry_type ?? "despesa_processual"
  );
  const [status, setStatus] = useState<FinancialEntryStatus>(
    entry?.status ?? "previsto"
  );
  const [amount, setAmount] = useState(entry?.amount?.toString() ?? "");
  const [dueAt, setDueAt] = useState(entry?.due_at ?? "");
  const [competence, setCompetence] = useState(entry?.competence ?? "");
  const [contractId, setContractId] = useState(entry?.contract_id ?? "");
  const [processId, setProcessId] = useState(entry?.process_id ?? "");
  const [officeId, setOfficeId] = useState(entry?.office_id ?? "");
  const [lawyerId, setLawyerId] = useState(entry?.lawyer_id ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(
    entry?.invoice_number ?? ""
  );
  const [paymentMethod, setPaymentMethod] = useState(
    entry?.payment_method ?? ""
  );
  const [costCenter, setCostCenter] = useState(entry?.cost_center ?? "");
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [paidAt, setPaidAt] = useState(entry?.paid_at ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      entryType,
      status,
      amount,
      dueAt,
      competence,
      contractId,
      processId,
      officeId,
      lawyerId,
      invoiceNumber,
      paymentMethod,
      costCenter,
      notes,
      paidAt,
    };

    startTransition(async () => {
      const result = entry
        ? await updateFinancialEntryAction(entry.id, payload)
        : await createFinancialEntryAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Salvo.");
      const id = entry?.id ?? result.data?.id;
      router.push(id ? `/financeiro/${id}` : "/financeiro");
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {entry ? "Editar lançamento" : "Novo lançamento"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select
              value={entryType}
              onValueChange={(value) => {
                if (value) setEntryType(value as FinancialEntryType);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ENTRY_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value) setStatus(value as FinancialEntryStatus);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ENTRY_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Valor</Label>
            <Input
              id="amount"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="0,00"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueAt">Vencimento</Label>
            <Input
              id="dueAt"
              type="date"
              required
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="competence">Competência</Label>
            <Input
              id="competence"
              type="date"
              value={competence}
              onChange={(e) => setCompetence(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invoiceNumber">Nota fiscal</Label>
            <Input
              id="invoiceNumber"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label>Contrato</Label>
            <Select
              value={contractId || null}
              onValueChange={(value) => setContractId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Opcional" />
              </SelectTrigger>
              <SelectContent>
                {contracts.map((contract) => (
                  <SelectItem key={contract.id} value={contract.id}>
                    {contract.contract_number} · {contract.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Processo</Label>
            <Select
              value={processId || null}
              onValueChange={(value) => setProcessId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Opcional" />
              </SelectTrigger>
              <SelectContent>
                {processes.map((process) => (
                  <SelectItem key={process.id} value={process.id}>
                    {process.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Escritório</Label>
            <Select
              value={officeId || null}
              onValueChange={(value) => setOfficeId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Opcional" />
              </SelectTrigger>
              <SelectContent>
                {offices.map((office) => (
                  <SelectItem key={office.id} value={office.id}>
                    {office.trade_name || office.legal_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Advogado</Label>
            <Select
              value={lawyerId || null}
              onValueChange={(value) => setLawyerId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Opcional" />
              </SelectTrigger>
              <SelectContent>
                {lawyers.map((lawyer) => (
                  <SelectItem key={lawyer.id} value={lawyer.id}>
                    {lawyer.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="paymentMethod">Forma de pagamento</Label>
            <Input
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="paidAt">Data de pagamento</Label>
            <Input
              id="paidAt"
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="costCenter">Centro de custo</Label>
            <Input
              id="costCenter"
              value={costCenter}
              onChange={(e) => setCostCenter(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Link
            href="/financeiro"
            className={buttonVariants({ variant: "ghost", size: "lg" })}
          >
            Cancelar
          </Link>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Salvando..." : "Salvar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
