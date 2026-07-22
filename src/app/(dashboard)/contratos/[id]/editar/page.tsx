import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { hasSupabaseConfig } from "@/lib/env";
import {
  getCurrentProfile,
  listOrganizationProfiles,
} from "@/modules/auth/queries/profiles";
import { ContractForm } from "@/modules/contracts/components/contract-form";
import { getContractById } from "@/modules/contracts/queries/contracts";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarContratoPage({ params }: PageProps) {
  const { id } = await params;
  const [contract, offices, lawyers, profiles] = await Promise.all([
    getContractById(id),
    listOffices(),
    listLawyers(),
    listOrganizationProfiles(),
  ]);

  if (!contract) {
    notFound();
  }

  const currentUser = hasSupabaseConfig()
    ? await getCurrentProfile()
    : null;

  if (hasSupabaseConfig() && !currentUser) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader title="Editar contrato" description={contract.title} />
      <ContractForm
        contract={contract}
        offices={offices}
        lawyers={lawyers}
        profiles={profiles}
        currentUserId={currentUser?.id}
      />
    </div>
  );
}
