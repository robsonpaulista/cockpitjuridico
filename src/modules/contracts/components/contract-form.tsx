"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createContractAction,
  updateContractAction,
} from "@/modules/contracts/actions/contracts";
import { uploadDocumentAction } from "@/modules/documents/actions/documents";
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
  FEE_MODEL_LABELS,
  type Contract,
  type ContractType,
} from "@/modules/contracts/types";
import type { ContractImportDraft } from "@/modules/contracts/utils/parse-contract-text";
import type { ContractStatus, FeeModel } from "@/types/contract";
import type { Office, Lawyer } from "@/types/office";
import type { Profile } from "@/types/auth";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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

type ContractFormProps = {
  contract?: Contract;
  offices: Office[];
  lawyers: Lawyer[];
  profiles: Profile[];
  currentUserId?: string;
  initialDraft?: ContractImportDraft;
  pendingPdf?: File | null;
};

export function ContractForm({
  contract,
  offices,
  lawyers,
  profiles,
  currentUserId,
  initialDraft,
  pendingPdf,
}: ContractFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [contractNumber, setContractNumber] = useState(
    contract?.contract_number ?? initialDraft?.contractNumber ?? ""
  );
  const [title, setTitle] = useState(
    contract?.title ?? initialDraft?.title ?? ""
  );
  const [contractType, setContractType] = useState<ContractType>(
    contract?.contract_type ?? initialDraft?.contractType ?? "escritorio"
  );
  const [status, setStatus] = useState<ContractStatus>(
    contract?.status ?? initialDraft?.status ?? "rascunho"
  );
  const [feeModel, setFeeModel] = useState<FeeModel>(
    contract?.fee_model ?? initialDraft?.feeModel ?? "mensalidade"
  );
  const [officeId, setOfficeId] = useState(
    contract?.office_id ?? initialDraft?.officeId ?? ""
  );
  const [lawyerId, setLawyerId] = useState(contract?.lawyer_id ?? "");
  const [legalResponsibleId, setLegalResponsibleId] = useState(
    contract?.legal_responsible_id ?? currentUserId ?? ""
  );
  const [object, setObject] = useState(
    contract?.object ?? initialDraft?.object ?? ""
  );
  const [scope, setScope] = useState(
    contract?.scope ?? initialDraft?.scope ?? ""
  );
  const [legalArea, setLegalArea] = useState(
    contract?.legal_area ?? initialDraft?.legalArea ?? ""
  );
  const [startsAt, setStartsAt] = useState(
    contract?.starts_at ?? initialDraft?.startsAt ?? ""
  );
  const [endsAt, setEndsAt] = useState(
    contract?.ends_at ?? initialDraft?.endsAt ?? ""
  );
  const [signedAt, setSignedAt] = useState(
    contract?.signed_at ?? initialDraft?.signedAt ?? ""
  );
  const [autoRenew, setAutoRenew] = useState(
    contract?.auto_renew ?? initialDraft?.autoRenew ?? false
  );
  const [monthlyValue, setMonthlyValue] = useState(
    contract?.monthly_value?.toString() ?? initialDraft?.monthlyValue ?? ""
  );
  const [fixedValue, setFixedValue] = useState(
    contract?.fixed_value?.toString() ?? initialDraft?.fixedValue ?? ""
  );
  const [estimatedTotalValue, setEstimatedTotalValue] = useState(
    contract?.estimated_total_value?.toString() ??
      initialDraft?.estimatedTotalValue ??
      ""
  );
  const [successFeePercentage, setSuccessFeePercentage] = useState(
    contract?.success_fee_percentage?.toString() ??
      initialDraft?.successFeePercentage ??
      ""
  );
  const [confidentiality, setConfidentiality] = useState(
    contract?.confidentiality ?? "normal"
  );
  const [notes, setNotes] = useState(
    contract?.notes ?? initialDraft?.notes ?? ""
  );
  const [closureReason, setClosureReason] = useState(
    contract?.closure_reason ?? ""
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      contractNumber,
      title,
      contractType,
      status,
      feeModel,
      officeId,
      lawyerId,
      legalResponsibleId,
      object,
      scope,
      legalArea,
      startsAt,
      endsAt,
      signedAt,
      autoRenew,
      monthlyValue,
      fixedValue,
      estimatedTotalValue,
      successFeePercentage,
      confidentiality,
      notes,
      closureReason,
    };

    startTransition(async () => {
      const result = contract
        ? await updateContractAction(contract.id, payload)
        : await createContractAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      const id = contract?.id ?? result.data?.id;

      if (!contract && id && pendingPdf) {
        const documentData = new FormData();
        documentData.set("file", pendingPdf);
        documentData.set("title", pendingPdf.name);
        documentData.set("category", "contrato");
        documentData.set("visibility", "interno");
        documentData.set("contractId", id);
        documentData.set("tags", "importacao,pdf-contrato");

        const uploadResult = await uploadDocumentAction(documentData);
        if (!uploadResult.success) {
          toast.warning(
            `Contrato salvo, mas o PDF não foi anexado: ${uploadResult.error}`
          );
        }
      }

      toast.success(result.message ?? "Salvo.");
      router.push(id ? `/contratos/${id}` : "/contratos");
      router.refresh();
    });
  }

  const needsClosureReason = [
    "encerrado",
    "rescindido",
    "cancelado",
  ].includes(status);

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {contract ? "Editar contrato" : "Novo contrato"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contractNumber">Número interno</Label>
            <Input
              id="contractNumber"
              required
              value={contractNumber}
              onChange={(e) => setContractNumber(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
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
            <Label>Tipo</Label>
            <Select
              value={contractType}
              onValueChange={(value) => {
                if (value) setContractType(value as ContractType);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CONTRACT_TYPE_LABELS).map(([value, label]) => (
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
                if (value) setStatus(value as ContractStatus);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Remuneração</Label>
            <Select
              value={feeModel}
              onValueChange={(value) => {
                if (value) setFeeModel(value as FeeModel);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FEE_MODEL_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Responsável jurídico</Label>
            <Select
              value={legalResponsibleId || null}
              onValueChange={(value) => setLegalResponsibleId(value ?? "")}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Obrigatório" />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.full_name}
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
            <Label htmlFor="startsAt">Início</Label>
            <Input
              id="startsAt"
              type="date"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endsAt">Término</Label>
            <Input
              id="endsAt"
              type="date"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signedAt">Assinatura</Label>
            <Input
              id="signedAt"
              type="date"
              value={signedAt}
              onChange={(e) => setSignedAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2 pt-7">
            <Checkbox
              id="autoRenew"
              checked={autoRenew}
              onCheckedChange={(checked) => setAutoRenew(checked === true)}
            />
            <Label htmlFor="autoRenew">Renovação automática</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="monthlyValue">Mensalidade</Label>
            <Input
              id="monthlyValue"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fixedValue">Valor fixo</Label>
            <Input
              id="fixedValue"
              value={fixedValue}
              onChange={(e) => setFixedValue(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="estimatedTotalValue">Valor estimado</Label>
            <Input
              id="estimatedTotalValue"
              value={estimatedTotalValue}
              onChange={(e) => setEstimatedTotalValue(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="successFeePercentage">% êxito</Label>
            <Input
              id="successFeePercentage"
              value={successFeePercentage}
              onChange={(e) => setSuccessFeePercentage(e.target.value)}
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
            <Label>Sigilo</Label>
            <Select
              value={confidentiality}
              onValueChange={(value) => {
                if (
                  value === "normal" ||
                  value === "confidencial" ||
                  value === "restrito"
                ) {
                  setConfidentiality(value);
                }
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
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="object">Objeto</Label>
            <Textarea
              id="object"
              value={object}
              onChange={(e) => setObject(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="scope">Escopo</Label>
            <Textarea
              id="scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
          {needsClosureReason ? (
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="closureReason">Motivo do encerramento</Label>
              <Textarea
                id="closureReason"
                required
                value={closureReason}
                onChange={(e) => setClosureReason(e.target.value)}
                className="min-h-20 rounded-xl"
              />
            </div>
          ) : null}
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
            href="/contratos"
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
