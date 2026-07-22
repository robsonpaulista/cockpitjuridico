"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createEventAction,
  updateEventAction,
} from "@/modules/events/actions/events";
import {
  EVENT_TYPE_LABELS,
  REMINDER_OPTIONS,
  type EventType,
  type LegalEvent,
} from "@/modules/events/types";
import { PRIORITY_LABELS } from "@/modules/processes/types";
import type { Office, Lawyer } from "@/types/office";
import type { LegalProcess } from "@/modules/processes/types";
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

type EventFormProps = {
  event?: LegalEvent;
  processes: LegalProcess[];
  offices: Office[];
  lawyers: Lawyer[];
  defaultProcessId?: string;
};

function toLocalInputValue(iso?: string | null, allDay?: boolean): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (allDay) {
    return date.toISOString().slice(0, 10);
  }
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function EventForm({
  event,
  processes,
  offices,
  lawyers,
  defaultProcessId,
}: EventFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [eventType, setEventType] = useState<EventType>(
    event?.event_type ?? "prazo_processual"
  );
  const [allDay, setAllDay] = useState(event?.all_day ?? false);
  const [startAt, setStartAt] = useState(
    toLocalInputValue(event?.start_at, event?.all_day)
  );
  const [endAt, setEndAt] = useState(
    toLocalInputValue(event?.end_at, event?.all_day)
  );
  const [priority, setPriority] = useState(event?.priority ?? "normal");
  const [processId, setProcessId] = useState(
    event?.process_id ?? defaultProcessId ?? ""
  );
  const [officeId, setOfficeId] = useState(event?.office_id ?? "");
  const [lawyerId, setLawyerId] = useState(event?.lawyer_id ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [meetingUrl, setMeetingUrl] = useState(event?.meeting_url ?? "");
  const [reminders, setReminders] = useState<number[]>(
    event?.reminder_settings?.length ? event.reminder_settings : [7, 1, 0]
  );

  function toggleReminder(value: number) {
    setReminders((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value].sort((a, b) => b - a)
    );
  }

  function handleSubmit(eventForm: React.FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();

    const payload = {
      title,
      description,
      eventType,
      startAt,
      endAt,
      allDay,
      priority,
      processId,
      officeId,
      lawyerId,
      location,
      meetingUrl,
      reminders,
    };

    startTransition(async () => {
      const result = event
        ? await updateEventAction(event.id, payload)
        : await createEventAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Salvo.");
      const id = event?.id ?? result.data?.id;
      router.push(id ? `/agenda/${id}` : "/agenda");
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {event ? "Editar prazo/evento" : "Novo prazo/evento"}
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
            <Label>Tipo</Label>
            <Select
              value={eventType}
              onValueChange={(value) => {
                if (value) setEventType(value as EventType);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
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

          <div className="flex items-center gap-2 md:col-span-2">
            <Checkbox
              id="allDay"
              checked={allDay}
              onCheckedChange={(checked) => setAllDay(checked === true)}
            />
            <Label htmlFor="allDay">Dia inteiro</Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="startAt">Data inicial</Label>
            <Input
              id="startAt"
              type={allDay ? "date" : "datetime-local"}
              required
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endAt">Data final</Label>
            <Input
              id="endAt"
              type={allDay ? "date" : "datetime-local"}
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label>Processo vinculado</Label>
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
            <Label htmlFor="location">Local</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meetingUrl">Link da reunião</Label>
            <Input
              id="meetingUrl"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label>Lembretes</Label>
            <div className="flex flex-wrap gap-3 rounded-xl border border-border/80 p-3">
              {REMINDER_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center gap-2 text-sm text-stone-700"
                >
                  <Checkbox
                    checked={reminders.includes(option.value)}
                    onCheckedChange={() => toggleReminder(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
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
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Link
            href="/agenda"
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
