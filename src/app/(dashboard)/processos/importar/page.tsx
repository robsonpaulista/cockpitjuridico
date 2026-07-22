import { PageHeader } from "@/components/shared/page-header";
import { ProcessListImportPanel } from "@/modules/processes/components/process-list-import-panel";

export default function ImportarProcessosPage() {
  return (
    <div>
      <PageHeader
        title="Importar processos"
        description="Importe vários processos de uma vez a partir de PDFs do TJ ou TRF."
      />
      <ProcessListImportPanel />
    </div>
  );
}
