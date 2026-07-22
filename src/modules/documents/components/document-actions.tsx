"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  deleteDocumentAction,
  getDocumentDownloadUrlAction,
} from "@/modules/documents/actions/documents";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type DocumentActionsProps = {
  documentId: string;
  canDelete: boolean;
};

export function DocumentActions({
  documentId,
  canDelete,
}: DocumentActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Card className="rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Ações</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button
          type="button"
          className="w-full rounded-xl"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              const result = await getDocumentDownloadUrlAction(documentId);
              if (!result.success) {
                toast.error(result.error);
                return;
              }
              window.open(result.data.url, "_blank", "noopener,noreferrer");
            });
          }}
        >
          Baixar (URL assinada)
        </Button>

        {canDelete ? (
          <Button
            type="button"
            variant="destructive"
            className="w-full rounded-xl"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm("Excluir este documento?")) return;
              startTransition(async () => {
                const result = await deleteDocumentAction(documentId);
                if (!result.success) {
                  toast.error(result.error);
                  return;
                }
                toast.success(result.message);
                router.push("/documentos");
                router.refresh();
              });
            }}
          >
            Excluir
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
