import { z } from "zod";

const optionalUuid = z.union([z.uuid(), z.literal("")]).optional();

export const financialEntrySchema = z.object({
  entryType: z.enum([
    "parcela_contratual",
    "mensalidade",
    "honorario_fixo",
    "honorario_exito",
    "custas",
    "despesa_processual",
    "reembolso",
    "provisao",
    "contingencia",
    "recuperacao",
    "outro",
  ]),
  amount: z.string().min(1, "Informe o valor"),
  dueAt: z.string().min(1, "Informe o vencimento"),
  competence: z.string().optional(),
  status: z
    .enum([
      "previsto",
      "aguardando_documento",
      "aguardando_aprovacao",
      "aprovado",
      "pago",
      "vencido",
      "cancelado",
    ])
    .optional(),
  contractId: optionalUuid,
  processId: optionalUuid,
  officeId: optionalUuid,
  lawyerId: optionalUuid,
  invoiceNumber: z.string().optional(),
  paymentMethod: z.string().optional(),
  costCenter: z.string().optional(),
  notes: z.string().optional(),
  paidAt: z.string().optional(),
});

export const markPaidSchema = z.object({
  entryId: z.uuid(),
  paidAt: z.string().min(1, "Informe a data de pagamento"),
  paymentMethod: z.string().optional(),
});

export const approveEntrySchema = z.object({
  entryId: z.uuid(),
});
