import { z } from "zod";

export const upsertIntegrationSchema = z.object({
  provider: z.enum(["gmail", "email_api", "datajud", "webhook"]),
  displayName: z.string().min(2, "Informe o nome"),
  status: z.enum(["disabled", "pending", "active", "error"]).default("pending"),
  config: z.record(z.string(), z.string()).default({}),
  secrets: z.record(z.string(), z.string()).optional(),
});

export const createWebhookSchema = z.object({
  name: z.string().min(2, "Informe o nome"),
  direction: z.enum(["inbound", "outbound"]).default("inbound"),
  targetUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  events: z.string().optional(),
});

export type UpsertIntegrationInput = z.infer<typeof upsertIntegrationSchema>;
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
