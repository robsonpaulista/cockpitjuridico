"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { syncProcessHistoryAction } from "@/modules/processes/actions/sync-process-history";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type SyncableProcess = {
  id: string;
  title: string;
  processNumber: string;
};

type SyncAllProcessesHistoryButtonProps = {
  processes: SyncableProcess[];
};

type ProgressState = {
  open: boolean;
  running: boolean;
  index: number;
  total: number;
  currentTitle: string;
  currentNumber: string;
  ok: number;
  missing: number;
  failed: number;
  elapsedMs: number;
  etaMs: number | null;
  lastError: string | null;
};

const INITIAL_PROGRESS: ProgressState = {
  open: false,
  running: false,
  index: 0,
  total: 0,
  currentTitle: "",
  currentNumber: "",
  ok: 0,
  missing: 0,
  failed: 0,
  elapsedMs: 0,
  etaMs: null,
  lastError: null,
};

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}min ${seconds.toString().padStart(2, "0")}s`;
}

export function SyncAllProcessesHistoryButton({
  processes,
}: SyncAllProcessesHistoryButtonProps) {
  const router = useRouter();
  const cancelRef = useRef(false);
  const [progress, setProgress] = useState<ProgressState>(INITIAL_PROGRESS);

  async function runSync() {
    const queue = processes.filter((item) => item.processNumber.trim());
    if (queue.length === 0) {
      toast.error("Nenhum processo com número CNJ para sincronizar.");
      return;
    }

    cancelRef.current = false;
    const startedAt = Date.now();
    const durations: number[] = [];

    setProgress({
      ...INITIAL_PROGRESS,
      open: true,
      running: true,
      total: queue.length,
      currentTitle: queue[0]?.title ?? "",
      currentNumber: queue[0]?.processNumber ?? "",
    });

    let ok = 0;
    let missing = 0;
    let failed = 0;
    let lastError: string | null = null;
    let stoppedEarly = false;

    for (let index = 0; index < queue.length; index += 1) {
      if (cancelRef.current) {
        stoppedEarly = true;
        break;
      }

      const item = queue[index];
      const remaining = queue.length - index;
      const avg =
        durations.length > 0
          ? durations.reduce((sum, value) => sum + value, 0) / durations.length
          : null;

      setProgress((prev) => ({
        ...prev,
        index,
        currentTitle: item.title,
        currentNumber: item.processNumber,
        elapsedMs: Date.now() - startedAt,
        etaMs: avg != null ? avg * remaining : null,
        ok,
        missing,
        failed,
        lastError,
      }));

      const stepStarted = Date.now();
      const result = await syncProcessHistoryAction(item.id);
      durations.push(Date.now() - stepStarted);

      if (!result.success) {
        const message = result.error;
        if (message.includes("last_history_sync_at")) {
          lastError = message;
          failed += 1;
          stoppedEarly = true;
          break;
        }
        if (
          message.toLowerCase().includes("não encontrado") ||
          message.toLowerCase().includes("nao encontrado")
        ) {
          missing += 1;
        } else {
          failed += 1;
          lastError = message;
        }
      } else {
        ok += 1;
      }

      setProgress((prev) => ({
        ...prev,
        index: index + 1,
        ok,
        missing,
        failed,
        lastError,
        elapsedMs: Date.now() - startedAt,
        etaMs:
          durations.length > 0
            ? (durations.reduce((sum, value) => sum + value, 0) /
                durations.length) *
              (queue.length - index - 1)
            : null,
      }));
    }

    const elapsedMs = Date.now() - startedAt;
    setProgress((prev) => ({
      ...prev,
      running: false,
      index: stoppedEarly ? prev.index : queue.length,
      ok,
      missing,
      failed,
      lastError,
      elapsedMs,
      etaMs: 0,
    }));

    router.refresh();

    if (cancelRef.current) {
      toast.message(
        `Atualização interrompida · ${ok} ok · ${missing} sem retorno · ${failed} com erro`
      );
      return;
    }

    if (failed > 0 && ok === 0 && missing === 0) {
      toast.error(lastError ?? "Falha ao sincronizar históricos.");
      return;
    }

    toast.success(
      [
        `${ok} atualizado(s)`,
        missing ? `${missing} sem retorno` : null,
        failed ? `${failed} com erro` : null,
        `em ${formatDuration(elapsedMs)}`,
      ]
        .filter(Boolean)
        .join(" · ")
    );
  }

  const percent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.index / progress.total) * 100))
      : 0;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={progress.running}
        onClick={() => {
          void runSync();
        }}
      >
        <RefreshCw
          className={`size-4 ${progress.running ? "animate-spin" : ""}`}
        />
        {progress.running ? "Atualizando..." : "Atualizar históricos"}
      </Button>

      <Dialog
        open={progress.open}
        onOpenChange={(open) => {
          if (!open && progress.running) {
            cancelRef.current = true;
            return;
          }
          if (!open) {
            setProgress(INITIAL_PROGRESS);
          }
        }}
      >
        <DialogContent
          className="sm:max-w-md"
          showCloseButton={!progress.running}
        >
          <DialogHeader>
            <DialogTitle>
              {progress.running
                ? "Atualizando históricos"
                : "Atualização concluída"}
            </DialogTitle>
            <DialogDescription>
              Consultando o DataJud processo a processo. Isso pode levar alguns
              minutos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {Math.min(progress.index, progress.total)} de {progress.total}
                </span>
                <span>{percent}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            {progress.running ? (
              <div className="rounded-xl border border-border/80 bg-muted/40 px-3 py-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Processo atual
                </p>
                <p className="mt-1 line-clamp-2 text-sm font-semibold text-foreground">
                  {progress.currentTitle || "—"}
                </p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                  {progress.currentNumber || "—"}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-border/80 px-3 py-2">
                <p className="text-xs text-muted-foreground">Decorrido</p>
                <p className="font-semibold">
                  {formatDuration(progress.elapsedMs)}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 px-3 py-2">
                <p className="text-xs text-muted-foreground">
                  {progress.running ? "Restante (est.)" : "Total"}
                </p>
                <p className="font-semibold">
                  {progress.running
                    ? progress.etaMs != null
                      ? formatDuration(progress.etaMs)
                      : "calculando…"
                    : formatDuration(progress.elapsedMs)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">
                {progress.ok} ok
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 font-medium text-muted-foreground">
                {progress.missing} sem retorno
              </span>
              <span className="rounded-full bg-destructive/10 px-2.5 py-1 font-medium text-destructive">
                {progress.failed} erro
              </span>
            </div>

            {progress.lastError ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {progress.lastError}
              </p>
            ) : null}
          </div>

          <DialogFooter className="sm:justify-between">
            {progress.running ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                Interromper
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setProgress(INITIAL_PROGRESS)}
              >
                Fechar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
