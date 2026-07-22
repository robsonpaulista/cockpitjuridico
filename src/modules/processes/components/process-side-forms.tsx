"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createMovementAction,
  createPartyAction,
} from "@/modules/processes/actions/processes";
import {
  PARTY_TYPE_LABELS,
  type PartyType,
  type PersonType,
} from "@/modules/processes/types";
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

export function AddPartyForm({ processId }: { processId: string }) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [partyType, setPartyType] = useState<PartyType>("autor");
  const [personType, setPersonType] = useState<PersonType>("juridica");
  const [cpfCnpj, setCpfCnpj] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createPartyAction({
        processId,
        name,
        partyType,
        personType,
        cpfCnpj,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setName("");
      setCpfCnpj("");
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Nova parte</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="partyName">Nome</Label>
            <Input
              id="partyName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label>Tipo de parte</Label>
            <Select
              value={partyType}
              onValueChange={(value) => {
                if (value) setPartyType(value as PartyType);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PARTY_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Pessoa</Label>
            <Select
              value={personType}
              onValueChange={(value) => {
                if (value === "fisica" || value === "juridica") {
                  setPersonType(value);
                }
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fisica">Física</SelectItem>
                <SelectItem value="juridica">Jurídica</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cpfCnpj">CPF/CNPJ</Label>
            <Input
              id="cpfCnpj"
              value={cpfCnpj}
              onChange={(e) => setCpfCnpj(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={isPending} className="rounded-xl">
              {isPending ? "Salvando..." : "Adicionar parte"}
            </Button>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}

export function AddMovementForm({ processId }: { processId: string }) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isRelevant, setIsRelevant] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createMovementAction({
        processId,
        title,
        description,
        isRelevant,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setTitle("");
      setDescription("");
      setIsRelevant(false);
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Nova movimentação
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="movementTitle">Título</Label>
            <Input
              id="movementTitle"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="movementDescription">Descrição</Label>
            <Textarea
              id="movementDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-20 rounded-xl"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={isRelevant}
              onChange={(e) => setIsRelevant(e.target.checked)}
              className="size-4 rounded border-border"
            />
            Movimentação relevante
          </label>
          <Button type="submit" disabled={isPending} className="rounded-xl">
            {isPending ? "Salvando..." : "Registrar"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
