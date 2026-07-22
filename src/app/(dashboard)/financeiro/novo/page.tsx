import { PageHeader } from "@/components/shared/page-header";
import { FinancialEntryForm } from "@/modules/financial/components/financial-entry-form";
import { listContracts } from "@/modules/contracts/queries/contracts";
import { listProcesses } from "@/modules/processes/queries/processes";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";

export default async function NovoLancamentoPage() {
  const [contracts, processes, offices, lawyers] = await Promise.all([
    listContracts(),
    listProcesses(),
    listOffices(),
    listLawyers(),
  ]);

  return (
    <div>
      <PageHeader
        title="Novo lançamento"
        description="Registre parcela, honorário, despesa ou recuperação."
      />
      <FinancialEntryForm
        contracts={contracts}
        processes={processes}
        offices={offices}
        lawyers={lawyers}
      />
    </div>
  );
}
