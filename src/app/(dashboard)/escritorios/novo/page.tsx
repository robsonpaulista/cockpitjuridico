import { PageHeader } from "@/components/shared/page-header";
import { OfficeForm } from "@/modules/offices/components/office-form";

export default function NovoEscritorioPage() {
  return (
    <div>
      <PageHeader
        title="Novo escritório"
        description="Cadastre um escritório de advocacia parceiro."
      />
      <OfficeForm />
    </div>
  );
}
