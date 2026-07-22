import { z } from "zod";

const optionalEmail = z.union([z.email("E-mail inválido"), z.literal("")]).optional();

export const processSchema = z.object({
  title: z.string().min(2, "Informe o título"),
  processNumber: z.string().optional(),
  internalCode: z.string().optional(),
  description: z.string().optional(),
  processType: z.string().optional(),
  legalArea: z.string().optional(),
  processClass: z.string().optional(),
  subject: z.string().optional(),
  court: z.string().optional(),
  courtLevel: z.string().optional(),
  jurisdiction: z.string().optional(),
  courtDivision: z.string().optional(),
  state: z.string().optional(),
  distributionDate: z.string().optional(),
  receivedAt: z.string().optional(),
  status: z.enum([
    "novo",
    "em_analise",
    "ativo",
    "aguardando_documentos",
    "aguardando_decisao",
    "em_recurso",
    "suspenso",
    "acordo",
    "encerrado_favoravel",
    "encerrado_desfavoravel",
    "arquivado",
  ]),
  currentStage: z.string().optional(),
  priority: z.enum(["baixa", "normal", "alta", "critica"]),
  confidentiality: z.enum(["normal", "confidencial", "restrito"]),
  riskLevel: z.enum(["baixo", "medio", "alto", "critico"]),
  lossProbability: z.union([
    z.enum(["remota", "possivel", "provavel", "definida"]),
    z.literal(""),
  ]).optional(),
  claimValue: z.string().optional(),
  estimatedLoss: z.string().optional(),
  provisionValue: z.string().optional(),
  officeId: z.union([z.uuid(), z.literal("")]).optional(),
  lawyerId: z.union([z.uuid(), z.literal("")]).optional(),
  internalResponsibleId: z.union([z.uuid(), z.literal("")]).optional(),
  costCenter: z.string().optional(),
  requestingDepartment: z.string().optional(),
  notes: z.string().optional(),
});

export const partySchema = z.object({
  processId: z.uuid(),
  partyType: z.enum([
    "autor",
    "reu",
    "interessado",
    "terceiro",
    "representante",
    "testemunha",
    "orgao_publico",
  ]),
  personType: z.enum(["fisica", "juridica"]),
  name: z.string().min(2, "Informe o nome da parte"),
  cpfCnpj: z.string().optional(),
  email: optionalEmail,
  phone: z.string().optional(),
  representativeName: z.string().optional(),
  notes: z.string().optional(),
});

export const movementSchema = z.object({
  processId: z.uuid(),
  title: z.string().min(2, "Informe o título"),
  description: z.string().optional(),
  movementType: z.string().optional(),
  movementDate: z.string().optional(),
  isRelevant: z.boolean().optional(),
  createsDeadline: z.boolean().optional(),
});

export type ProcessInput = z.infer<typeof processSchema>;
export type PartyInput = z.infer<typeof partySchema>;
export type MovementInput = z.infer<typeof movementSchema>;
