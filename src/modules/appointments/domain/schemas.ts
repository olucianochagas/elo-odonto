import { z } from "zod";
import type {
  AppointmentStatus,
  AppointmentType,
} from "@/shared/types/database";

export const APPOINTMENT_STATUS_LABELS_PT_BR: Record<AppointmentStatus, string> =
  {
    scheduled: "Agendada",
    confirmed: "Confirmada",
    checked_in: "Na recepção",
    in_progress: "Em atendimento",
    completed: "Concluída",
    cancelled: "Cancelada",
    no_show: "Falta",
  };

export const APPOINTMENT_TYPE_LABELS_PT_BR: Record<AppointmentType, string> = {
  evaluation: "Avaliação",
  cleaning: "Profilaxia",
  restoration: "Restauração",
  endodontics: "Endodontia (Canal)",
  surgery: "Cirurgia",
  orthodontics: "Ortodontia",
  prosthesis: "Prótese",
  follow_up: "Retorno",
  emergency: "Urgência",
};

export const appointmentSchema = z
  .object({
    patientId: z.string().uuid("Selecione um paciente válido."),
    dentistId: z.string().uuid("Selecione um cirurgião-dentista válido."),
    chairId: z.string().uuid().optional().nullable(),
    startsAt: z.string().min(1, "Informe a data e hora de início."),
    endsAt: z.string().min(1, "Informe a data e hora de término."),
    appointmentType: z
      .enum([
        "evaluation",
        "cleaning",
        "restoration",
        "endodontics",
        "surgery",
        "orthodontics",
        "prosthesis",
        "follow_up",
        "emergency",
      ])
      .default("evaluation"),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) => new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime(),
    {
      message: "O horário de término deve ser posterior ao início.",
      path: ["endsAt"],
    },
  );

export type AppointmentInput = z.infer<typeof appointmentSchema>;

export interface SchedulableSlot {
  id?: string;
  dentistId: string;
  chairId?: string | null;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
}

export function hasAppointmentConflict(
  candidate: Omit<SchedulableSlot, "status">,
  existing: SchedulableSlot[],
): { conflict: boolean; reason?: string } {
  const startA = new Date(candidate.startsAt).getTime();
  const endA = new Date(candidate.endsAt).getTime();

  for (const slot of existing) {
    if (candidate.id && slot.id === candidate.id) continue;
    if (slot.status === "cancelled" || slot.status === "no_show") continue;

    const startB = new Date(slot.startsAt).getTime();
    const endB = new Date(slot.endsAt).getTime();
    const overlaps = startA < endB && endA > startB;

    if (!overlaps) continue;

    if (slot.dentistId === candidate.dentistId) {
      return {
        conflict: true,
        reason: "O cirurgião-dentista já possui atendimento neste horário.",
      };
    }

    if (
      candidate.chairId &&
      slot.chairId &&
      slot.chairId === candidate.chairId
    ) {
      return {
        conflict: true,
        reason: "A cadeira/consultório já está ocupada neste horário.",
      };
    }
  }

  return { conflict: false };
}

export function formatTimeRangePtBr(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const dateFmt = start.toLocaleDateString("pt-BR");
  const startTime = start.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dateFmt} · ${startTime} – ${endTime}`;
}
