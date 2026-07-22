"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteContractAction } from "@/modules/contracts/actions/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type DeleteContractButtonProps = {
  contractId: string;
  contractNumber: string;
  title: string;
};

export function DeleteContractButton({
  contractId,
  contractNumber,
  title,
}: DeleteContractButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (reason.trim().length < 3) {
      toast.error("Informe o motivo da exclusão.");
      return;
    }

    startTransition(async () => {
      const result = await deleteContractAction({
        contractId,
        reason: reason.trim(),
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Contrato excluído.");
      setOpen(false);
      setReason("");
      router.push("/contratos");
      router.refresh();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="destructive" size="lg"
          />
        }
      >
        Excluir
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir contrato?</AlertDialogTitle>
          <AlertDialogDescription>
            Remove {contractNumber} ({title}) da listagem. A exclusão é
            registrada em Auditoria com o motivo informado.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 text-left">
          <Label htmlFor="deleteReason">Motivo da exclusão</Label>
          <Textarea
            id="deleteReason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Obrigatório para o log de auditoria"
            className="min-h-24 rounded-xl"
            disabled={isPending}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              handleDelete();
            }}
          >
            {isPending ? "Excluindo..." : "Confirmar exclusão"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
