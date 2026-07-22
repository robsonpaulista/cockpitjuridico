"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { syncProcessHistoryAction } from "@/modules/processes/actions/sync-process-history";
import { Button } from "@/components/ui/button";

type SyncProcessHistoryButtonProps = {
  processId: string;
  disabled?: boolean;
};

export function SyncProcessHistoryButton({
  processId,
  disabled,
}: SyncProcessHistoryButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      disabled={disabled || isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await syncProcessHistoryAction(processId);
          if (!result.success) {
            toast.error(result.error);
            return;
          }
          toast.success(result.message ?? "Histórico atualizado.");
          router.refresh();
        });
      }}
    >
      <RefreshCw className={`size-4 ${isPending ? "animate-spin" : ""}`} />
      {isPending ? "Consultando DataJud..." : "Atualizar histórico"}
    </Button>
  );
}
