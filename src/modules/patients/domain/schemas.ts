import { z } from "zod";
import type { ConsentType } from "@/shared/types/database";
import { isValidCpf, normalizeCpf } from "./cpf";

export const CONSENT_TYPE_LABELS_PT_BR: Record<ConsentType, string> = {
  data_processing: "Tratamento de Dados Pessoais e de Saúde (LGPD Art. 11)",
  clinical_treatment: "Consentimento Livre e Esclarecido de Tratamento",
  imaging_use: "Uso de Imagens e Radiografias Clínicas",
  communications: "Comunicações e Lembretes de Consulta",
};

export const patientSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe o nome completo do paciente.")
    .max(140),
  cpf: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? normalizeCpf(val) : undefined))
    .refine((val) => !val || isValidCpf(val), "CPF inválido."),
  birthDate: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val : undefined)),
  sex: z
    .enum(["female", "male", "other", "undisclosed"])
    .optional()
    .default("undisclosed"),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val : undefined)),
  email: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val : undefined))
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "E-mail inválido.",
    ),
});

export const patientConsentSchema = z.object({
  consentType: z.enum([
    "data_processing",
    "clinical_treatment",
    "imaging_use",
    "communications",
  ]),
  version: z.string().trim().min(1).default("1.0"),
  granted: z.boolean(),
  notes: z.string().trim().max(500).optional(),
});

export type PatientInput = z.infer<typeof patientSchema>;
export type PatientConsentInput = z.infer<typeof patientConsentSchema>;
