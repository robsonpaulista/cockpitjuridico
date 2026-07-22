"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { completeEventAction } from "@/modules/events/actions/events";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CompleteEventFormProps = {
  eventId: string;
  disabled?: boolean;
};

export function CompleteEventForm({
  eventId,
  disabled,
}: CompleteEventFormProps) {
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await completeEventAction({
        eventId,
        completionNotes: notes,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Prazo concluído.");
      setNotes("");
    });
  }

  if (disabled) {
    return null;
  }

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Concluir prazo</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="completionNotes">Observação da conclusão</Label>
            <Textarea
              id="completionNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-20 rounded-xl"
              placeholder="Registre evidência ou observação da conclusão"
            />
          </div>
          <Button type="submit" className="rounded-xl" disabled={isPending}>
            {isPending ? "Concluindo..." : "Marcar como concluído"}
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
