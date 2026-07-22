"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  importProcessListAction,
  previewProcessListPdfAction,
} from "@/modules/processes/actions/import-process-list";
import type { ParsedProcessDraft } from "@/modules/processes/utils/parse-process-list-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ProcessListImportPanel() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [sourceLabel, setSourceLabel] = useState("");
  const [items, setItems] = useState<ParsedProcessDraft[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.set("file", file);

    startTransition(async () => {
      const result = await previewProcessListPdfAction(formData);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setSourceLabel(result.data.sourceLabel);
      setItems(result.data.processes);
      setWarnings(result.data.warnings);
      toast.success(result.message ?? "PDF lido.");
    });
  }

  function toggleItem(processNumber: string, selected: boolean) {
    setItems((current) =>
      current.map((item) =>
        item.processNumber === processNumber ? { ...item, selected } : item
      )
    );
  }

  function toggleAll(selected: boolean) {
    setItems((current) => current.map((item) => ({ ...item, selected })));
  }

  function handleImport() {
    const selected = items.filter((item) => item.selected);
    if (selected.length === 0) {
      toast.error("Selecione ao menos um processo.");
      return;
    }

    startTransition(async () => {
      const result = await importProcessListAction({ items: selected });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Importação concluída.");
      router.push("/processos");
      router.refresh();
    });
  }

  const selectedCount = items.filter((item) => item.selected).length;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Importar lista PDF (TJ / TRF)
          </CardTitle>
          <CardDescription>
            Envie um PDF com vários números CNJ. O sistema detecta todos os
            processos, partes e resumo para você revisar antes de cadastrar.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
            {isPending ? "Processando..." : "Selecionar PDF"}
          </Button>
        </CardContent>
      </Card>

      {items.length > 0 ? (
        <Card className="rounded-2xl border-border/80 shadow-soft">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              {sourceLabel}: {items.length} processo(s)
            </CardTitle>
            <CardDescription>
              {selectedCount} selecionado(s) para importar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {warnings.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-amber-800">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-xl"
                onClick={() => toggleAll(true)}
              >
                Selecionar todos
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-9 rounded-xl"
                onClick={() => toggleAll(false)}
              >
                Limpar seleção
              </Button>
              <Button
                type="button"
                className="h-9 rounded-xl"
                disabled={isPending || selectedCount === 0}
                onClick={handleImport}
              >
                {isPending
                  ? "Importando..."
                  : `Importar ${selectedCount} processo(s)`}
              </Button>
            </div>

            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.processNumber}
                  className="rounded-xl border border-border/80 bg-muted/60 p-4"
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={item.selected}
                      onCheckedChange={(checked) =>
                        toggleItem(item.processNumber, checked === true)
                      }
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1 space-y-1 text-sm">
                      <p className="font-semibold text-foreground">
                        {item.processNumber}
                      </p>
                      <p className="text-stone-700">{item.title}</p>
                      <p className="text-muted-foreground">
                        {[item.court, item.courtDivision, item.status]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {item.plaintiff || item.defendant ? (
                        <p className="text-muted-foreground">
                          {item.plaintiff ?? "—"} x {item.defendant ?? "—"}
                        </p>
                      ) : null}
                      {item.description ? (
                        <p className="line-clamp-2 text-muted-foreground">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
