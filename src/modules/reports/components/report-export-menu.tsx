"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileSpreadsheet, FileText, Sheet } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReportSection } from "@/modules/reports/types";

type ReportExportMenuProps = {
  section: ReportSection;
  disabled?: boolean;
};

const FILTER_KEYS = ["status", "risk", "area", "type"] as const;

export function ReportExportMenu({
  section,
  disabled = false,
}: ReportExportMenuProps) {
  const searchParams = useSearchParams();

  const exportQuery = useMemo(() => {
    const params = new URLSearchParams();
    params.set("section", section);

    // Relatório detalhado (o da tela) em todas as abas, menos o resumo.
    if (section !== "resumo") {
      params.set("detail", "1");
      for (const key of FILTER_KEYS) {
        const value = searchParams.get(key);
        if (value && value !== "__all__" && value !== "all") {
          params.set(key, value);
        }
      }
    }

    return params;
  }, [section, searchParams]);

  function download(format: "csv" | "xlsx" | "pdf") {
    const params = new URLSearchParams(exportQuery);
    params.set("format", format);
    window.location.assign(`/api/exports/reports?${params.toString()}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold shadow-soft outline-none hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <Download className="size-4" />
        Exportar
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem onClick={() => download("csv")}>
          <FileText className="size-4" />
          Exportar CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => download("xlsx")}>
          <Sheet className="size-4" />
          Exportar Excel (XLS)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => download("pdf")}>
          <FileSpreadsheet className="size-4" />
          Exportar PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
