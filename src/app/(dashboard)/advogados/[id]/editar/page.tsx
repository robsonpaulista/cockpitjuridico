import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { LawyerForm } from "@/modules/offices/components/lawyer-form";
import {
  getLawyerById,
  listOffices,
} from "@/modules/offices/queries/offices";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarAdvogadoPage({ params }: PageProps) {
  const { id } = await params;
  const [lawyer, offices] = await Promise.all([
    getLawyerById(id),
    listOffices(),
  ]);

  if (!lawyer) {
    notFound();
  }

  return (
    <div>
      <PageHeader title="Editar advogado" description={lawyer.full_name} />
      <LawyerForm lawyer={lawyer} offices={offices} />
    </div>
  );
}
