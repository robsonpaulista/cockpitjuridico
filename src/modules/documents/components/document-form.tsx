"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  uploadDocumentAction,
  updateDocumentAction,
} from "@/modules/documents/actions/documents";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
  MAX_DOCUMENT_SIZE_BYTES,
  type DocumentCategory,
  type DocumentVisibility,
  type LegalDocument,
} from "@/modules/documents/types";
import type { Contract } from "@/modules/contracts/types";
import type { LegalProcess } from "@/modules/processes/types";
import type { Office } from "@/types/office";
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

type DocumentFormProps = {
  document?: LegalDocument;
  contracts: Contract[];
  processes: LegalProcess[];
  offices: Office[];
  defaultProcessId?: string;
  defaultContractId?: string;
};

export function DocumentForm({
  document,
  contracts,
  processes,
  offices,
  defaultProcessId,
  defaultContractId,
}: DocumentFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(document?.title ?? "");
  const [description, setDescription] = useState(document?.description ?? "");
  const [category, setCategory] = useState<DocumentCategory>(
    document?.category ?? "outro"
  );
  const [visibility, setVisibility] = useState<DocumentVisibility>(
    document?.visibility ?? "interno"
  );
  const [processId, setProcessId] = useState(
    document?.process_id ?? defaultProcessId ?? ""
  );
  const [contractId, setContractId] = useState(
    document?.contract_id ?? defaultContractId ?? ""
  );
  const [officeId, setOfficeId] = useState(document?.office_id ?? "");
  const [tags, setTags] = useState(document?.tags?.join(", ") ?? "");
  const [file, setFile] = useState<File | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      if (document) {
        const result = await updateDocumentAction(document.id, {
          title,
          description,
          category,
          visibility,
          processId,
          contractId,
          officeId,
          tags,
        });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        toast.success(result.message ?? "Salvo.");
        router.push(`/documentos/${document.id}`);
        router.refresh();
        return;
      }

      if (!file) {
        toast.error("Selecione um arquivo.");
        return;
      }

      if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
        toast.error("Arquivo excede 25 MB.");
        return;
      }

      const formData = new FormData();
      formData.set("file", file);
      formData.set("title", title || file.name);
      formData.set("description", description);
      formData.set("category", category);
      formData.set("visibility", visibility);
      formData.set("processId", processId);
      formData.set("contractId", contractId);
      formData.set("officeId", officeId);
      formData.set("tags", tags);

      const result = await uploadDocumentAction(formData);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Enviado.");
      router.push(
        result.data?.id ? `/documentos/${result.data.id}` : "/documentos"
      );
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {document ? "Editar documento" : "Enviar documento"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {!document ? (
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="file">Arquivo</Label>
              <Input
                id="file"
                type="file"
                required
                className="h-11 rounded-xl"
                onChange={(e) => {
                  const next = e.target.files?.[0] ?? null;
                  setFile(next);
                  if (next && !title.trim()) {
                    setTitle(next.name.replace(/\.[^.]+$/, ""));
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                PDF, Word, Excel ou imagem · até 25 MB
              </p>
            </div>
          ) : (
            <div className="md:col-span-2 rounded-xl border border-border/80 bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
              Arquivo: <span className="font-medium">{document.file_name}</span>
            </div>
          )}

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
            <Label>Categoria</Label>
            <Select
              value={category}
              onValueChange={(value) => {
                if (value) setCategory(value as DocumentCategory);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DOCUMENT_CATEGORY_LABELS).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Visibilidade</Label>
            <Select
              value={visibility}
              onValueChange={(value) => {
                if (value) setVisibility(value as DocumentVisibility);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DOCUMENT_VISIBILITY_LABELS).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  )
                )}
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
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="separadas por vírgula"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Link
            href="/documentos"
            className={buttonVariants({ variant: "ghost", size: "lg" })}
          >
            Cancelar
          </Link>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending
              ? document
                ? "Salvando..."
                : "Enviando..."
              : document
                ? "Salvar"
                : "Enviar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
