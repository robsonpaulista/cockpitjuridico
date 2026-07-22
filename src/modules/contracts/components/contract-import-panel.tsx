"use client";

import { useRef, useState, useTransition } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { importContractPdfAction } from "@/modules/contracts/actions/import-contract-pdf";
import type { ContractImportDraft } from "@/modules/contracts/utils/parse-contract-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ContractImportPanelProps = {
  onImported: (draft: ContractImportDraft, file: File) => void;
};

export function ContractImportPanel({ onImported }: ContractImportPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [lastDraft, setLastDraft] = useState<ContractImportDraft | null>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.set("file", file);

    startTransition(async () => {
      const result = await importContractPdfAction(formData);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setLastDraft(result.data);
      onImported(result.data, file);
      toast.success(result.message ?? "PDF importado.");
    });
  }

  return (
    <Card className="mb-6 rounded-2xl border-border/80 shadow-soft">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">
          Importar PDF de contrato
        </CardTitle>
        <CardDescription>
          Envie o PDF para extrair partes, objeto, honorários e datas. Se o
          escritório (contratado) ainda não existir, ele é cadastrado em
          Escritórios e já vem selecionado no formulário.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="outline" size="lg"
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileUp className="size-4" />
          )}
          {isPending ? "Lendo PDF..." : "Selecionar PDF"}
        </Button>

        {lastDraft ? (
          <div className="rounded-xl border border-border/80 bg-muted/60 p-4 text-sm">
            {lastDraft.highlights.length > 0 ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {lastDraft.highlights.map((item) => (
                  <li key={`${item.label}-${item.value}`}>
                    <span className="text-muted-foreground">{item.label}: </span>
                    <span className="font-medium text-foreground">
                      {item.value}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {lastDraft.warnings.length > 0 ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-amber-800">
                {lastDraft.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
