import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ProcessForm } from "@/modules/processes/components/process-form";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";
import { getProcessById } from "@/modules/processes/queries/processes";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarProcessoPage({ params }: PageProps) {
  const { id } = await params;
  const [process, offices, lawyers] = await Promise.all([
    getProcessById(id),
    listOffices(),
    listLawyers(),
  ]);

  if (!process) {
    notFound();
  }

  return (
    <div>
      <PageHeader title="Editar processo" description={process.title} />
      <ProcessForm process={process} offices={offices} lawyers={lawyers} />
    </div>
  );
}
