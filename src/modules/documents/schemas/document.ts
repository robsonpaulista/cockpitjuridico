import { z } from "zod";

export const documentMetaSchema = z.object({
  title: z.string().min(2, "Informe o título"),
  description: z.string().optional(),
  category: z.enum([
    "peticao",
    "contrato",
    "aditivo",
    "procuracao",
    "sentenca",
    "acordao",
    "despacho",
    "comprovante",
    "nota_fiscal",
    "parecer",
    "correspondencia",
    "outro",
  ]),
  visibility: z.enum(["interno", "compartilhado", "restrito"]).default("interno"),
  processId: z.string().optional(),
  contractId: z.string().optional(),
  eventId: z.string().optional(),
  financialEntryId: z.string().optional(),
  officeId: z.string().optional(),
  tags: z.string().optional(),
});

export const updateDocumentSchema = documentMetaSchema;

export type DocumentMetaInput = z.infer<typeof documentMetaSchema>;
