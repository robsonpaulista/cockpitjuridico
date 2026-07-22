import { z } from "zod";

export const notificationPreferencesSchema = z.object({
  inAppEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  prazoVencido: z.boolean(),
  prazoProximo: z.boolean(),
  contratoVencendo: z.boolean(),
  pagamentoVencido: z.boolean(),
  documentoNovo: z.boolean(),
  sistema: z.boolean(),
});

export type NotificationPreferencesInput = z.infer<
  typeof notificationPreferencesSchema
>;
