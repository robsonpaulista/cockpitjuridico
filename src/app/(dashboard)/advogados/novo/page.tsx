import { PageHeader } from "@/components/shared/page-header";
import { LawyerForm } from "@/modules/offices/components/lawyer-form";
import { listOffices } from "@/modules/offices/queries/offices";

type PageProps = {
  searchParams: Promise<{ officeId?: string }>;
};

export default async function NovoAdvogadoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const offices = await listOffices();

  return (
    <div>
      <PageHeader
        title="Novo advogado"
        description="Cadastre um advogado interno ou externo."
      />
      <LawyerForm offices={offices} defaultOfficeId={params.officeId} />
    </div>
  );
}
