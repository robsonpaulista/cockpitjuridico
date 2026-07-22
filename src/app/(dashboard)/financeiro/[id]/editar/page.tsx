import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FinancialEntryForm } from "@/modules/financial/components/financial-entry-form";
import { getFinancialEntryById } from "@/modules/financial/queries/financial";
import { listContracts } from "@/modules/contracts/queries/contracts";
import { listProcesses } from "@/modules/processes/queries/processes";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarLancamentoPage({ params }: PageProps) {
  const { id } = await params;
  const [entry, contracts, processes, offices, lawyers] = await Promise.all([
    getFinancialEntryById(id),
    listContracts(),
    listProcesses(),
    listOffices(),
    listLawyers(),
  ]);

  if (!entry) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title="Editar lançamento"
        description="Atualize valores, status e vínculos."
      />
      <FinancialEntryForm
        entry={entry}
        contracts={contracts}
        processes={processes}
        offices={offices}
        lawyers={lawyers}
      />
    </div>
  );
}
