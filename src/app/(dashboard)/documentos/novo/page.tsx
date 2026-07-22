import { PageHeader } from "@/components/shared/page-header";
import { DocumentForm } from "@/modules/documents/components/document-form";
import { listContracts } from "@/modules/contracts/queries/contracts";
import { listProcesses } from "@/modules/processes/queries/processes";
import { listOffices } from "@/modules/offices/queries/offices";

type PageProps = {
  searchParams: Promise<{
    processId?: string;
    contractId?: string;
  }>;
};

export default async function NovoDocumentoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [contracts, processes, offices] = await Promise.all([
    listContracts(),
    listProcesses(),
    listOffices(),
  ]);

  return (
    <div>
      <PageHeader
        title="Enviar documento"
        description="Upload privado no Storage com metadados e vínculos."
      />
      <DocumentForm
        contracts={contracts}
        processes={processes}
        offices={offices}
        defaultProcessId={params.processId}
        defaultContractId={params.contractId}
      />
    </div>
  );
}
