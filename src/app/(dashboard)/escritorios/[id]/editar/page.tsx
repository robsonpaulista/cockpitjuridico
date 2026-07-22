import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { OfficeForm } from "@/modules/offices/components/office-form";
import { getOfficeById } from "@/modules/offices/queries/offices";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarEscritorioPage({ params }: PageProps) {
  const { id } = await params;
  const office = await getOfficeById(id);

  if (!office) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title="Editar escritório"
        description={office.trade_name || office.legal_name}
      />
      <OfficeForm office={office} />
    </div>
  );
}
