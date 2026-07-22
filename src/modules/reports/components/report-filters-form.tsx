"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FileBarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_TYPE_LABELS,
} from "@/modules/contracts/types";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_VISIBILITY_LABELS,
} from "@/modules/documents/types";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
} from "@/modules/events/types";
import {
  ENTRY_STATUS_LABELS,
  ENTRY_TYPE_LABELS,
} from "@/modules/financial/types";
import {
  PROCESS_STATUS_LABELS,
  RISK_LEVEL_LABELS,
} from "@/modules/processes/types";
import type { ReportSection } from "@/modules/reports/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const ALL = "all";

type FilterValues = {
  status: string;
  risk: string;
  area: string;
  type: string;
};

type ReportFiltersFormProps = {
  section: ReportSection;
  initial: Partial<FilterValues>;
  areaOptions: string[];
};

type FieldKey = keyof FilterValues;

function optionsFromRecord(record: Record<string, string>) {
  return Object.entries(record).map(([value, label]) => ({ value, label }));
}

function fieldsForSection(
  section: ReportSection,
  areaOptions: string[]
): { key: FieldKey; label: string; options: { value: string; label: string }[] }[] {
  const areas = areaOptions.map((value) => ({ value, label: value }));

  switch (section) {
    case "juridico":
      return [
        {
          key: "status",
          label: "Status",
          options: optionsFromRecord(PROCESS_STATUS_LABELS),
        },
        {
          key: "risk",
          label: "Risco",
          options: optionsFromRecord(RISK_LEVEL_LABELS),
        },
        { key: "area", label: "Área", options: areas },
      ];
    case "contratos":
      return [
        {
          key: "status",
          label: "Status",
          options: optionsFromRecord(CONTRACT_STATUS_LABELS),
        },
        {
          key: "type",
          label: "Tipo",
          options: optionsFromRecord(CONTRACT_TYPE_LABELS),
        },
        { key: "area", label: "Área", options: areas },
      ];
    case "prazos":
      return [
        {
          key: "status",
          label: "Status",
          options: optionsFromRecord(EVENT_STATUS_LABELS),
        },
        {
          key: "type",
          label: "Tipo",
          options: optionsFromRecord(EVENT_TYPE_LABELS),
        },
      ];
    case "financeiro":
      return [
        {
          key: "status",
          label: "Status",
          options: optionsFromRecord(ENTRY_STATUS_LABELS),
        },
        {
          key: "type",
          label: "Tipo",
          options: optionsFromRecord(ENTRY_TYPE_LABELS),
        },
      ];
    case "documentos":
      return [
        {
          key: "type",
          label: "Categoria",
          options: optionsFromRecord(DOCUMENT_CATEGORY_LABELS),
        },
        {
          key: "status",
          label: "Visibilidade",
          options: optionsFromRecord(DOCUMENT_VISIBILITY_LABELS),
        },
      ];
    case "escritorios":
      return [
        {
          key: "status",
          label: "Status",
          options: [
            { value: "active", label: "Ativo" },
            { value: "inactive", label: "Inativo" },
          ],
        },
        { key: "area", label: "Área", options: areas },
      ];
    default:
      return [];
  }
}

export function ReportFiltersForm({
  section,
  initial,
  areaOptions,
}: ReportFiltersFormProps) {
  const router = useRouter();
  const fields = fieldsForSection(section, areaOptions);
  const [values, setValues] = useState<FilterValues>({
    status: initial.status || ALL,
    risk: initial.risk || ALL,
    area: initial.area || ALL,
    type: initial.type || ALL,
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams({ section, gerar: "1" });
    for (const field of fields) {
      const value = values[field.key];
      if (value && value !== ALL) {
        params.set(field.key, value);
      }
    }
    router.push(`/relatorios?${params.toString()}`);
  }

  if (fields.length === 0) return null;

  return (
    <Card className="mb-4 rounded-2xl border-border/80 shadow-soft">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Filtros do relatório</CardTitle>
        <CardDescription>
          Escolha os critérios e clique em Gerar relatório para listar os registros.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end"
        >
          {fields.map((field) => (
            <div key={field.key} className="min-w-[180px] flex-1 space-y-2">
              <Label htmlFor={`report-filter-${field.key}`}>{field.label}</Label>
              <Select
                value={values[field.key]}
                onValueChange={(value) => {
                  if (!value) return;
                  setValues((current) => ({
                    ...current,
                    [field.key]: value,
                  }));
                }}
              >
                <SelectTrigger
                  id={`report-filter-${field.key}`}
                  className="h-11 w-full rounded-xl"
                >
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Todos</SelectItem>
                  {field.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <Button type="submit" size="lg" className="lg:ml-auto">
            <FileBarChart className="size-4" />
            Gerar relatório
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
