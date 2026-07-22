import { z } from "zod";
import { BRAZIL_STATES } from "@/lib/formatting/documents";

const stateSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim().toUpperCase() || undefined)
  .refine(
    (value) => !value || (BRAZIL_STATES as readonly string[]).includes(value),
    "UF inválida"
  );

const optionalEmail = z.union([z.email("E-mail inválido"), z.literal("")]).optional();

export const officeSchema = z.object({
  legalName: z.string().min(2, "Informe a razão social"),
  tradeName: z.string().optional(),
  cnpj: z.string().optional(),
  email: optionalEmail,
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: stateSchema,
  zipCode: z.string().optional(),
  contactName: z.string().optional(),
  areas: z.string().optional(),
  status: z.enum(["active", "inactive"]).default("active"),
  relationshipStartedAt: z.string().optional(),
  notes: z.string().optional(),
});

export const lawyerSchema = z.object({
  fullName: z.string().min(2, "Informe o nome completo"),
  email: optionalEmail,
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  oabNumber: z.string().optional(),
  oabState: stateSchema,
  officeId: z.union([z.uuid(), z.literal("")]).optional(),
  lawyerType: z.enum(["interno", "externo"]).default("externo"),
  areas: z.string().optional(),
  status: z.enum(["active", "inactive"]).default("active"),
  notes: z.string().optional(),
});

export type OfficeInput = z.infer<typeof officeSchema>;
export type LawyerInput = z.infer<typeof lawyerSchema>;
