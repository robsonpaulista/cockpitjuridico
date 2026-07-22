"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createProcessAction,
  updateProcessAction,
} from "@/modules/processes/actions/processes";
import {
  PRIORITY_LABELS,
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
  type LegalProcess,
} from "@/modules/processes/types";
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

type ProcessFormProps = {
  process?: LegalProcess;
  offices: Office[];
  lawyers: Lawyer[];
};

export function ProcessForm({ process, offices, lawyers }: ProcessFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(process?.title ?? "");
  const [processNumber, setProcessNumber] = useState(
    process?.process_number ?? ""
  );
  const [internalCode, setInternalCode] = useState(
    process?.internal_code ?? ""
  );
  const [description, setDescription] = useState(process?.description ?? "");
  const [legalArea, setLegalArea] = useState(process?.legal_area ?? "");
  const [processType, setProcessType] = useState(process?.process_type ?? "");
  const [subject, setSubject] = useState(process?.subject ?? "");
  const [court, setCourt] = useState(process?.court ?? "");
  const [courtLevel, setCourtLevel] = useState(process?.court_level ?? "");
  const [jurisdiction, setJurisdiction] = useState(
    process?.jurisdiction ?? ""
  );
  const [state, setState] = useState(process?.state ?? "");
  const [status, setStatus] = useState(process?.status ?? "novo");
  const [priority, setPriority] = useState(process?.priority ?? "normal");
  const [riskLevel, setRiskLevel] = useState(process?.risk_level ?? "baixo");
  const [confidentiality, setConfidentiality] = useState(
    process?.confidentiality ?? "normal"
  );
  const [claimValue, setClaimValue] = useState(
    process?.claim_value?.toString() ?? ""
  );
  const [officeId, setOfficeId] = useState(process?.office_id ?? "");
  const [lawyerId, setLawyerId] = useState(process?.lawyer_id ?? "");
  const [notes, setNotes] = useState(process?.notes ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      title,
      processNumber,
      internalCode,
      description,
      legalArea,
      processType,
      subject,
      court,
      courtLevel,
      jurisdiction,
      state,
      status,
      priority,
      riskLevel,
      confidentiality,
      claimValue,
      officeId,
      lawyerId,
      notes,
    };

    startTransition(async () => {
      const result = process
        ? await updateProcessAction(process.id, payload)
        : await createProcessAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Salvo.");
      const id = process?.id ?? result.data?.id;
      router.push(id ? `/processos/${id}` : "/processos");
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {process ? "Editar processo" : "Novo processo"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="processNumber">Número do processo</Label>
            <Input
              id="processNumber"
              value={processNumber}
              onChange={(e) => setProcessNumber(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="0000000-00.0000.0.00.0000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="internalCode">Código interno</Label>
            <Input
              id="internalCode"
              value={internalCode}
              onChange={(e) => setInternalCode(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="legalArea">Área jurídica</Label>
            <Input
              id="legalArea"
              value={legalArea}
              onChange={(e) => setLegalArea(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="processType">Tipo</Label>
            <Input
              id="processType"
              value={processType}
              onChange={(e) => setProcessType(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="court">Tribunal</Label>
            <Input
              id="court"
              value={court}
              onChange={(e) => setCourt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="courtLevel">Instância</Label>
            <Input
              id="courtLevel"
              value={courtLevel}
              onChange={(e) => setCourtLevel(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="jurisdiction">Comarca</Label>
            <Input
              id="jurisdiction"
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">UF</Label>
            <Input
              id="state"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="h-11 rounded-xl"
              maxLength={2}
            />
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value) setStatus(value as typeof status);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROCESS_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Prioridade</Label>
            <Select
              value={priority}
              onValueChange={(value) => {
                if (value) setPriority(value as typeof priority);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Risco</Label>
            <Select
              value={riskLevel}
              onValueChange={(value) => {
                if (value) setRiskLevel(value as typeof riskLevel);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(RISK_LEVEL_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Sigilo</Label>
            <Select
              value={confidentiality}
              onValueChange={(value) => {
                if (value) setConfidentiality(value as typeof confidentiality);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="confidencial">Confidencial</SelectItem>
                <SelectItem value="restrito">Restrito</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="claimValue">Valor da causa</Label>
            <Input
              id="claimValue"
              value={claimValue}
              onChange={(e) => setClaimValue(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="0,00"
            />
          </div>
          <div className="space-y-2">
            <Label>Escritório</Label>
            <Select
              value={officeId || null}
              onValueChange={(value) => setOfficeId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Selecione" />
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
                <SelectValue placeholder="Selecione" />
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
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="subject">Assunto</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-24 rounded-xl"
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
            href="/processos"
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
