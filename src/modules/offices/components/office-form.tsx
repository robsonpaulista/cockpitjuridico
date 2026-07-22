"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createOfficeAction,
  updateOfficeAction,
} from "@/modules/offices/actions/offices";
import { BRAZIL_STATES } from "@/lib/formatting/documents";
import { cn } from "@/lib/utils";
import type { Office } from "@/types/office";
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

type OfficeFormProps = {
  office?: Office;
};

export function OfficeForm({ office }: OfficeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [legalName, setLegalName] = useState(office?.legal_name ?? "");
  const [tradeName, setTradeName] = useState(office?.trade_name ?? "");
  const [cnpj, setCnpj] = useState(office?.cnpj ?? "");
  const [email, setEmail] = useState(office?.email ?? "");
  const [phone, setPhone] = useState(office?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(office?.whatsapp ?? "");
  const [website, setWebsite] = useState(office?.website ?? "");
  const [address, setAddress] = useState(office?.address ?? "");
  const [city, setCity] = useState(office?.city ?? "");
  const [state, setState] = useState(office?.state ?? "");
  const [zipCode, setZipCode] = useState(office?.zip_code ?? "");
  const [contactName, setContactName] = useState(office?.contact_name ?? "");
  const [areas, setAreas] = useState(office?.areas.join(", ") ?? "");
  const [status, setStatus] = useState<"active" | "inactive">(
    office?.status ?? "active"
  );
  const [relationshipStartedAt, setRelationshipStartedAt] = useState(
    office?.relationship_started_at ?? ""
  );
  const [notes, setNotes] = useState(office?.notes ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      legalName,
      tradeName,
      cnpj,
      email,
      phone,
      whatsapp,
      website,
      address,
      city,
      state,
      zipCode,
      contactName,
      areas,
      status,
      relationshipStartedAt,
      notes,
    };

    startTransition(async () => {
      const result = office
        ? await updateOfficeAction(office.id, payload)
        : await createOfficeAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Salvo.");
      if (!office && result.data?.id) {
        router.push(`/escritorios/${result.data.id}`);
      } else if (office) {
        router.push(`/escritorios/${office.id}`);
      } else {
        router.push("/escritorios");
      }
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {office ? "Editar escritório" : "Novo escritório"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="legalName">Razão social</Label>
            <Input
              id="legalName"
              required
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tradeName">Nome fantasia</Label>
            <Input
              id="tradeName"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cnpj">CNPJ</Label>
            <Input
              id="cnpj"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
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
            <Label htmlFor="website">Site</Label>
            <Input
              id="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="address">Endereço</Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="city">Cidade</Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">UF</Label>
            <Select
              value={state || null}
              onValueChange={(value) => setState(value ?? "")}
            >
              <SelectTrigger id="state" className="h-11 w-full rounded-xl">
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
          <div className="space-y-2">
            <Label htmlFor="zipCode">CEP</Label>
            <Input
              id="zipCode"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactName">Contato principal</Label>
            <Input
              id="contactName"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="h-11 rounded-xl"
            />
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
            <Label htmlFor="relationshipStartedAt">Início da relação</Label>
            <Input
              id="relationshipStartedAt"
              type="date"
              value={relationshipStartedAt}
              onChange={(e) => setRelationshipStartedAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="areas">Áreas de atuação (separadas por vírgula)</Label>
            <Input
              id="areas"
              value={areas}
              onChange={(e) => setAreas(e.target.value)}
              className="h-11 rounded-xl"
              placeholder="Trabalhista, Cível, Tributário"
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
            href="/escritorios"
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
