import { z } from "zod";

export const anamnesisSchema = z.object({
  allergies: z.array(z.string().trim().min(1)).default([]),
  comorbidities: z.array(z.string().trim().min(1)).default([]),
  medications: z.array(z.string().trim().min(1)).default([]),
  pregnantOrLactating: z.boolean().default(false),
  smoker: z.boolean().default(false),
  bleedingDisorder: z.boolean().default(false),
  anesthesiaReaction: z.boolean().default(false),
  chiefComplaint: z.string().trim().max(1000).optional().default(""),
  dentalHistory: z.string().trim().max(2000).optional().default(""),
});

export type AnamnesisInput = z.infer<typeof anamnesisSchema>;

export function parseCommaSeparatedList(raw: string): string[] {
  return raw
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function extractClinicalAlerts(anamnesis: {
  allergies: string[];
  comorbidities: string[];
  medications: string[];
  pregnantOrLactating?: boolean;
  bleedingDisorder?: boolean;
  anesthesiaReaction?: boolean;
}): string[] {
  const alerts: string[] = [];

  for (const allergy of anamnesis.allergies) {
    if (allergy.trim()) alerts.push(`Alergia: ${allergy.trim()}`);
  }

  if (anamnesis.anesthesiaReaction) {
    alerts.push("Reação prévia à anestesia local");
  }

  if (anamnesis.bleedingDisorder) {
    alerts.push("Distúrbio de coagulação / sangramento");
  }

  if (anamnesis.pregnantOrLactating) {
    alerts.push("Gestante ou lactante");
  }

  for (const comorbidity of anamnesis.comorbidities) {
    if (comorbidity.trim()) alerts.push(`Comorbidade: ${comorbidity.trim()}`);
  }

  for (const medication of anamnesis.medications) {
    const lower = medication.toLowerCase();
    const isHighRisk =
      lower.includes("anticoagul") ||
      lower.includes("varfarina") ||
      lower.includes("marevan") ||
      lower.includes("rivaroxabana") ||
      lower.includes("xarelto") ||
      lower.includes("apixabana") ||
      lower.includes("aas") ||
      lower.includes("bisfosfonato") ||
      lower.includes("alendronato") ||
      lower.includes("insulina") ||
      lower.includes("corticoide");

    if (isHighRisk) {
      alerts.push(`Medicação de atenção: ${medication.trim()}`);
    }
  }

  return Array.from(new Set(alerts));
}
