import { z } from "zod";

const optionalUuid = z.union([z.uuid(), z.literal("")]).optional();

export const contractSchema = z.object({
  contractNumber: z.string().min(1, "Informe o número interno"),
  title: z.string().min(2, "Informe o título"),
  contractType: z.enum([
    "escritorio",
    "advogado_individual",
    "consultoria",
    "assessoria_mensal",
    "atuacao_por_processo",
    "atuacao_por_projeto",
    "exito",
    "hibrido",
    "convenio",
    "outro",
  ]),
  officeId: optionalUuid,
  lawyerId: optionalUuid,
  object: z.string().optional(),
  scope: z.string().optional(),
  legalArea: z.string().optional(),
  signedAt: z.string().optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  noticePeriodDays: z.string().optional(),
  autoRenew: z.boolean().optional(),
  decisionDeadline: z.string().optional(),
  status: z.enum([
    "rascunho",
    "em_aprovacao",
    "ativo",
    "suspenso",
    "proximo_vencimento",
    "encerrado",
    "rescindido",
    "cancelado",
  ]),
  feeModel: z.enum([
    "valor_fixo",
    "mensalidade",
    "por_hora",
    "por_processo",
    "por_atividade",
    "percentual_exito",
    "hibrido",
  ]),
  fixedValue: z.string().optional(),
  monthlyValue: z.string().optional(),
  hourlyValue: z.string().optional(),
  successFeePercentage: z.string().optional(),
  financialLimit: z.string().optional(),
  estimatedTotalValue: z.string().optional(),
  costCenter: z.string().optional(),
  legalResponsibleId: z.uuid("Todo contrato deve ter responsável jurídico"),
  contractManagerId: optionalUuid,
  paymentTerms: z.string().optional(),
  relevantClauses: z.string().optional(),
  confidentiality: z.enum(["normal", "confidencial", "restrito"]),
  notes: z.string().optional(),
  closureReason: z.string().optional(),
});

export const amendmentSchema = z.object({
  contractId: z.uuid(),
  amendmentNumber: z.string().min(1, "Informe o número do aditivo"),
  amendmentType: z.enum([
    "prazo",
    "valor",
    "escopo",
    "remuneracao",
    "responsaveis",
    "rescisao",
    "outro",
  ]),
  description: z.string().min(2, "Informe a descrição"),
  signedAt: z.string().optional(),
  effectiveAt: z.string().optional(),
  newEndDate: z.string().optional(),
  valueChange: z.string().optional(),
  newSuccessFeePercentage: z.string().optional(),
  newScope: z.string().optional(),
});

export const obligationSchema = z.object({
  contractId: z.uuid(),
  title: z.string().min(2, "Informe o título"),
  description: z.string().optional(),
  dueAt: z.string().optional(),
  recurrence: z.string().optional(),
});

export const linkProcessSchema = z.object({
  contractId: z.uuid(),
  processId: z.uuid("Selecione um processo"),
  notes: z.string().optional(),
});

export const closeContractSchema = z.object({
  contractId: z.uuid(),
  closureReason: z.string().min(2, "Informe o motivo do encerramento"),
});

export const deleteContractSchema = z.object({
  contractId: z.uuid(),
  reason: z
    .string()
    .min(3, "Informe o motivo da exclusão")
    .max(500, "Motivo muito longo"),
});
