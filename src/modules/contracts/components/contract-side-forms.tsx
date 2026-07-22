"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createAmendmentAction,
  createObligationAction,
  linkProcessToContractAction,
} from "@/modules/contracts/actions/contracts";
import {
  AMENDMENT_TYPE_LABELS,
  type AmendmentType,
} from "@/modules/contracts/types";
import type { LegalProcess } from "@/modules/processes/types";
import { Button } from "@/components/ui/button";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AddAmendmentForm({ contractId }: { contractId: string }) {
  const [isPending, startTransition] = useTransition();
  const [amendmentNumber, setAmendmentNumber] = useState("");
  const [amendmentType, setAmendmentType] = useState<AmendmentType>("prazo");
  const [description, setDescription] = useState("");
  const [newEndDate, setNewEndDate] = useState("");
  const [valueChange, setValueChange] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createAmendmentAction({
        contractId,
        amendmentNumber,
        amendmentType,
        description,
        newEndDate,
        valueChange,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setAmendmentNumber("");
      setDescription("");
      setNewEndDate("");
      setValueChange("");
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Novo aditivo</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="amendmentNumber">Número</Label>
            <Input
              id="amendmentNumber"
              required
              value={amendmentNumber}
              onChange={(e) => setAmendmentNumber(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select
              value={amendmentType}
              onValueChange={(value) => {
                if (value) setAmendmentType(value as AmendmentType);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(AMENDMENT_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="newEndDate">Nova data de término</Label>
            <Input
              id="newEndDate"
              type="date"
              value={newEndDate}
              onChange={(e) => setNewEndDate(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="valueChange">Alteração de valor</Label>
            <Input
              id="valueChange"
              value={valueChange}
              onChange={(e) => setValueChange(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amendmentDescription">Descrição</Label>
            <Textarea
              id="amendmentDescription"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
          <Button type="submit" disabled={isPending} className="rounded-xl">
            {isPending ? "Salvando..." : "Registrar aditivo"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}

export function AddObligationForm({ contractId }: { contractId: string }) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createObligationAction({
        contractId,
        title,
        description,
        dueAt,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setTitle("");
      setDescription("");
      setDueAt("");
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Nova obrigação</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="obligationTitle">Título</Label>
            <Input
              id="obligationTitle"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueAt">Vencimento</Label>
            <Input
              id="dueAt"
              type="date"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="obligationDescription">Descrição</Label>
            <Textarea
              id="obligationDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
          <Button type="submit" disabled={isPending} className="rounded-xl">
            {isPending ? "Salvando..." : "Adicionar obrigação"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}

export function LinkProcessForm({
  contractId,
  processes,
}: {
  contractId: string;
  processes: LegalProcess[];
}) {
  const [isPending, startTransition] = useTransition();
  const [processId, setProcessId] = useState("");
  const [notes, setNotes] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await linkProcessToContractAction({
        contractId,
        processId,
        notes,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setProcessId("");
      setNotes("");
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Vincular processo
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label>Processo</Label>
            <Select
              value={processId || null}
              onValueChange={(value) => setProcessId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Selecione" />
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
            <Label htmlFor="linkNotes">Observações</Label>
            <Textarea
              id="linkNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-16 rounded-xl"
            />
          </div>
          <Button
            type="submit"
            disabled={isPending || !processId}
            className="rounded-xl"
          >
            {isPending ? "Vinculando..." : "Vincular"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
