import { z } from "zod";
import type { EvolutionStatus } from "@/shared/types/database";

export const clinicalEvolutionSchema = z.object({
  procedureSummary: z
    .string()
    .trim()
    .min(3, "Descreva o resumo do procedimento (mín. 3 caracteres).")
    .max(200),
  clinicalNotes: z
    .string()
    .trim()
    .min(5, "Descreva a evolução clínica (mín. 5 caracteres).")
    .max(5000),
  toothReferences: z.array(z.number().int().min(11).max(85)).default([]),
  finalize: z.boolean().default(false),
});

export const evolutionAddendumSchema = z.object({
  evolutionId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(3, "Informe o motivo da retificação/adendo.")
    .max(200),
  content: z
    .string()
    .trim()
    .min(5, "Descreva o conteúdo do adendo (mín. 5 caracteres).")
    .max(3000),
});

export function canEditEvolution(status: EvolutionStatus): boolean {
  return status === "draft";
}

export function canAddAddendum(status: EvolutionStatus): boolean {
  return status === "finalized";
}

export function canFinalizeEvolution(
  status: EvolutionStatus,
  dentistCroSnapshot: string | null | undefined,
): { allowed: boolean; reason?: string } {
  if (status === "finalized") {
    return {
      allowed: false,
      reason: "Esta evolução já está finalizada e imutável.",
    };
  }
  if (!dentistCroSnapshot || dentistCroSnapshot.trim().length < 3) {
    return {
      allowed: false,
      reason:
        "CRO/UF do profissional é obrigatório para finalizar a evolução clínica (exigência CFO).",
    };
  }
  return { allowed: true };
}

export function parseToothReferences(raw: string): number[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((token) => Number(token.trim()))
        .filter((num) => Number.isInteger(num) && num >= 11 && num <= 85),
    ),
  );
}
