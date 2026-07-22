import { z } from "zod";

export const eventSchema = z.object({
  title: z.string().min(2, "Informe o título"),
  description: z.string().optional(),
  eventType: z.enum([
    "prazo_processual",
    "prazo_interno",
    "audiencia",
    "reuniao",
    "pericia",
    "sessao",
    "sustentacao",
    "entrega_documento",
    "pagamento",
    "vencimento_contrato",
    "renovacao_contrato",
    "outro",
  ]),
  startAt: z.string().min(1, "Informe a data inicial"),
  endAt: z.string().optional(),
  allDay: z.boolean().optional(),
  priority: z.enum(["baixa", "normal", "alta", "critica"]),
  status: z
    .enum(["pendente", "em_andamento", "concluido", "cancelado", "vencido"])
    .optional(),
  processId: z.union([z.uuid(), z.literal("")]).optional(),
  officeId: z.union([z.uuid(), z.literal("")]).optional(),
  lawyerId: z.union([z.uuid(), z.literal("")]).optional(),
  internalResponsibleId: z.union([z.uuid(), z.literal("")]).optional(),
  location: z.string().optional(),
  meetingUrl: z.string().optional(),
  reminders: z.array(z.number()).optional(),
});

export const completeEventSchema = z.object({
  eventId: z.uuid(),
  completionNotes: z.string().optional(),
});

export type EventInput = z.infer<typeof eventSchema>;
export type CompleteEventInput = z.infer<typeof completeEventSchema>;
