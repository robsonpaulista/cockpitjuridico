import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DocumentForm } from "@/modules/documents/components/document-form";
import { getDocumentById } from "@/modules/documents/queries/documents";
import { listContracts } from "@/modules/contracts/queries/contracts";
import { listProcesses } from "@/modules/processes/queries/processes";
import { listOffices } from "@/modules/offices/queries/offices";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarDocumentoPage({ params }: PageProps) {
  const { id } = await params;
  const [document, contracts, processes, offices] = await Promise.all([
    getDocumentById(id),
    listContracts(),
    listProcesses(),
    listOffices(),
  ]);

  if (!document) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title="Editar documento"
        description="Atualize metadados e vínculos (o arquivo permanece o mesmo)."
      />
      <DocumentForm
        document={document}
        contracts={contracts}
        processes={processes}
        offices={offices}
      />
    </div>
  );
}
