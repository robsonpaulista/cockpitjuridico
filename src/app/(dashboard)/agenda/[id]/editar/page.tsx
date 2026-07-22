import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EventForm } from "@/modules/events/components/event-form";
import { getEventById } from "@/modules/events/queries/events";
import { listOffices, listLawyers } from "@/modules/offices/queries/offices";
import { listProcesses } from "@/modules/processes/queries/processes";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditarPrazoPage({ params }: PageProps) {
  const { id } = await params;
  const [event, processes, offices, lawyers] = await Promise.all([
    getEventById(id),
    listProcesses(),
    listOffices(),
    listLawyers(),
  ]);

  if (!event) {
    notFound();
  }

  return (
    <div>
      <PageHeader title="Editar prazo" description={event.title} />
      <EventForm
        event={event}
        processes={processes}
        offices={offices}
        lawyers={lawyers}
      />
    </div>
  );
}
