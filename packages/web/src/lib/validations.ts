import { z } from "zod";

export const relayConfigSchema = z.object({
  type_transport: z.string().min(1),
  numero_relance: z.number().int().min(1),
  delai_heures:   z.number().int().positive(),
});

export const emailTemplateSchema = z.object({
  type_transport: z.string().min(1),
  numero_relance: z.number().int().min(1),
  sujet:          z.string().min(1),
  corps_html:     z.string().min(1),
});

export const smtpConfigSchema = z.object({
  email_expediteur: z.string().email(),
  password:         z.string().min(1),
  host:             z.string().default("smtp.office365.com"),
  port:             z.number().int().positive().default(587),
});

export type RelayConfigInput    = z.infer<typeof relayConfigSchema>;
export type EmailTemplateInput  = z.infer<typeof emailTemplateSchema>;
export type SmtpConfigInput     = z.infer<typeof smtpConfigSchema>;
