import { PageHeader } from "@/components/shared/page-header";
import { ProcessForm } from "@/modules/processes/components/process-form";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";

export default async function NovoProcessoPage() {
  const [offices, lawyers] = await Promise.all([listOffices(), listLawyers()]);

  return (
    <div>
      <PageHeader
        title="Novo processo"
        description="Cadastre um processo jurídico na organização."
      />
      <ProcessForm offices={offices} lawyers={lawyers} />
    </div>
  );
}
