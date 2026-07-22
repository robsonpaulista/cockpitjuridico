"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createLawyerAction,
  updateLawyerAction,
} from "@/modules/offices/actions/offices";
import { BRAZIL_STATES } from "@/lib/formatting/documents";
import { cn } from "@/lib/utils";
import type { Lawyer, Office } from "@/types/office";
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

type LawyerFormProps = {
  lawyer?: Lawyer;
  offices: Office[];
  defaultOfficeId?: string;
};

export function LawyerForm({
  lawyer,
  offices,
  defaultOfficeId,
}: LawyerFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState(lawyer?.full_name ?? "");
  const [email, setEmail] = useState(lawyer?.email ?? "");
  const [phone, setPhone] = useState(lawyer?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(lawyer?.whatsapp ?? "");
  const [oabNumber, setOabNumber] = useState(lawyer?.oab_number ?? "");
  const [oabState, setOabState] = useState(lawyer?.oab_state ?? "");
  const [officeId, setOfficeId] = useState(
    lawyer?.office_id ?? defaultOfficeId ?? ""
  );
  const [lawyerType, setLawyerType] = useState<"interno" | "externo">(
    lawyer?.lawyer_type ?? "externo"
  );
  const [areas, setAreas] = useState(lawyer?.areas.join(", ") ?? "");
  const [status, setStatus] = useState<"active" | "inactive">(
    lawyer?.status ?? "active"
  );
  const [notes, setNotes] = useState(lawyer?.notes ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      fullName,
      email,
      phone,
      whatsapp,
      oabNumber,
      oabState,
      officeId,
      lawyerType,
      areas,
      status,
      notes,
    };

    startTransition(async () => {
      const result = lawyer
        ? await updateLawyerAction(lawyer.id, payload)
        : await createLawyerAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Salvo.");
      if (!lawyer && result.data?.id) {
        router.push(`/advogados/${result.data.id}`);
      } else if (lawyer) {
        router.push(`/advogados/${lawyer.id}`);
      } else {
        router.push("/advogados");
      }
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {lawyer ? "Editar advogado" : "Novo advogado"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="fullName">Nome completo</Label>
            <Input
              id="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input
              id="whatsapp"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lawyerType">Tipo</Label>
            <Select
              value={lawyerType}
              onValueChange={(value) => {
                if (value === "interno" || value === "externo") {
                  setLawyerType(value);
                }
              }}
            >
              <SelectTrigger id="lawyerType" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="interno">Interno</SelectItem>
                <SelectItem value="externo">Externo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="oabNumber">OAB</Label>
            <Input
              id="oabNumber"
              value={oabNumber}
              onChange={(e) => setOabNumber(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="oabState">UF da OAB</Label>
            <Select
              value={oabState || null}
              onValueChange={(value) => setOabState(value ?? "")}
            >
              <SelectTrigger id="oabState" className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {BRAZIL_STATES.map((uf) => (
                  <SelectItem key={uf} value={uf}>
                    {uf}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="officeId">Escritório</Label>
            <Select
              value={officeId || null}
              onValueChange={(value) => setOfficeId(value ?? "")}
            >
              <SelectTrigger id="officeId" className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Sem vínculo" />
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
            <Label htmlFor="status">Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value === "active" || value === "inactive") {
                  setStatus(value);
                }
              }}
            >
              <SelectTrigger id="status" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="areas">Áreas (vírgula)</Label>
            <Input
              id="areas"
              value={areas}
              onChange={(e) => setAreas(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-24 rounded-xl"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Link
            href="/advogados"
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
