import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { hasSupabaseConfig } from "@/lib/env";
import { getCurrentProfile, listOrganizationProfiles } from "@/modules/auth/queries/profiles";
import { NewContractView } from "@/modules/contracts/components/new-contract-view";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";

export default async function NovoContratoPage() {
  const [offices, lawyers, profiles] = await Promise.all([
    listOffices(),
    listLawyers(),
    listOrganizationProfiles(),
  ]);

  const currentUser = hasSupabaseConfig()
    ? await getCurrentProfile()
    : null;

  if (hasSupabaseConfig() && !currentUser) {
    redirect("/login");
  }

  return (
    <div>
      <PageHeader
        title="Novo contrato"
        description="Importe um PDF ou cadastre um contrato com escritório ou advogado."
      />
      <NewContractView
        offices={offices}
        lawyers={lawyers}
        profiles={profiles}
        currentUserId={currentUser?.id}
      />
    </div>
  );
}
