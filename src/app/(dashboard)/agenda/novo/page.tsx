import { PageHeader } from "@/components/shared/page-header";
import { EventForm } from "@/modules/events/components/event-form";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";
import { listProcesses } from "@/modules/processes/queries/processes";

type PageProps = {
  searchParams: Promise<{ processId?: string }>;
};

export default async function NovoPrazoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [processes, offices, lawyers] = await Promise.all([
    listProcesses(),
    listOffices(),
    listLawyers(),
  ]);

  return (
    <div>
      <PageHeader
        title="Novo prazo"
        description="Cadastre um prazo, audiência ou compromisso."
      />
      <EventForm
        processes={processes}
        offices={offices}
        lawyers={lawyers}
        defaultProcessId={params.processId}
      />
    </div>
  );
}
