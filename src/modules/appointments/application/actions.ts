"use server";

import { revalidatePath } from "next/cache";
import { canManagePatients } from "@/modules/organizations/domain/roles";
import { isSupabaseConfigured } from "@/shared/config/env";
import { sendAppointmentReminderEmail } from "@/shared/lib/email/resend";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import type { AppointmentStatus } from "@/shared/types/database";
import {
  APPOINTMENT_TYPE_LABELS_PT_BR,
  appointmentSchema,
  formatTimeRangePtBr,
  hasAppointmentConflict,
} from "../domain/schemas";

export interface AppointmentActionState {
  error?: string;
  success?: string;
}

export async function createAppointmentAction(
  _prevState: AppointmentActionState,
  formData: FormData,
): Promise<AppointmentActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const startsRaw = String(formData.get("startsAt") ?? "");
  const durationMinutes = Number(formData.get("durationMinutes") ?? 60);

  const startsDate = new Date(startsRaw);
  if (Number.isNaN(startsDate.getTime())) {
    return { error: "Informe uma data e horário de início válidos." };
  }
  const endsDate = new Date(
    startsDate.getTime() + Math.max(15, durationMinutes) * 60_000,
  );

  const parsed = appointmentSchema.safeParse({
    patientId: formData.get("patientId"),
    dentistId: formData.get("dentistId"),
    chairId: formData.get("chairId") || null,
    startsAt: startsDate.toISOString(),
    endsAt: endsDate.toISOString(),
    appointmentType: formData.get("appointmentType") || "evaluation",
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !canManagePatients(membership.role)) {
    return { error: "Sem permissão para criar agendamentos." };
  }

  // Check overlapping appointments in the same organization
  const { data: existingRows } = await supabase
    .from("appointments")
    .select("id, dentist_id, chair_id, starts_at, ends_at, status")
    .eq("organization_id", organizationId)
    .not("status", "in", "(cancelled,no_show)")
    .lt("starts_at", parsed.data.endsAt)
    .gt("ends_at", parsed.data.startsAt);

  const conflictCheck = hasAppointmentConflict(
    {
      dentistId: parsed.data.dentistId,
      chairId: parsed.data.chairId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
    },
    (existingRows ?? []).map((row) => ({
      id: row.id,
      dentistId: row.dentist_id,
      chairId: row.chair_id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
    })),
  );

  if (conflictCheck.conflict) {
    return { error: conflictCheck.reason };
  }

  const { data: inserted, error } = await supabase
    .from("appointments")
    .insert({
      organization_id: organizationId,
      patient_id: parsed.data.patientId,
      dentist_id: parsed.data.dentistId,
      chair_id: parsed.data.chairId ?? null,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      appointment_type: parsed.data.appointmentType,
      notes: parsed.data.notes ?? null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Não foi possível agendar a consulta." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "appointment",
    entity_id: inserted.id,
    action: "created",
    metadata: {
      patient_id: parsed.data.patientId,
      dentist_id: parsed.data.dentistId,
      starts_at: parsed.data.startsAt,
    },
  });

  revalidatePath(`/app/${orgSlug}/appointments`);
  return { success: "Consulta agendada com sucesso." };
}

export async function updateAppointmentStatusAction(input: {
  organizationId: string;
  orgSlug: string;
  appointmentId: string;
  status: AppointmentStatus;
}): Promise<AppointmentActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("role")
    .eq("organization_id", input.organizationId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !canManagePatients(membership.role)) {
    return { error: "Sem permissão para atualizar agendamentos." };
  }

  const { error } = await supabase
    .from("appointments")
    .update({ status: input.status })
    .eq("id", input.appointmentId)
    .eq("organization_id", input.organizationId);

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_id: user.id,
    entity_type: "appointment",
    entity_id: input.appointmentId,
    action: `status_${input.status}`,
    metadata: { status: input.status },
  });

  revalidatePath(`/app/${input.orgSlug}/appointments`);
  return { success: "Status da consulta atualizado." };
}

export async function sendAppointmentReminderAction(input: {
  organizationId: string;
  orgSlug: string;
  organizationName: string;
  appointmentId: string;
}): Promise<AppointmentActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const { data: appt } = await supabase
    .from("appointments")
    .select(
      "id, starts_at, ends_at, appointment_type, patients ( full_name, email ), profiles ( full_name ), organization_chairs ( name )",
    )
    .eq("id", input.appointmentId)
    .eq("organization_id", input.organizationId)
    .maybeSingle();

  if (!appt) return { error: "Consulta não encontrada." };

  const patient = appt.patients as unknown as {
    full_name: string;
    email: string | null;
  } | null;
  const dentist = appt.profiles as unknown as { full_name: string } | null;
  const chair = appt.organization_chairs as unknown as { name: string } | null;

  if (!patient?.email) {
    return { error: "Este paciente não possui e-mail cadastrado." };
  }

  const result = await sendAppointmentReminderEmail({
    recipientEmail: patient.email,
    patientName: patient.full_name,
    organizationName: input.organizationName,
    dentistName: dentist?.full_name ?? "Equipe clínica",
    startsAtFormatted: formatTimeRangePtBr(appt.starts_at, appt.ends_at),
    appointmentTypeLabel: APPOINTMENT_TYPE_LABELS_PT_BR[appt.appointment_type],
    chairName: chair?.name ?? null,
  });

  if (!result.delivered) {
    return { error: `Falha ao enviar lembrete: ${result.error}` };
  }

  await supabase
    .from("appointments")
    .update({ reminder_sent_at: new Date().toISOString() })
    .eq("id", input.appointmentId)
    .eq("organization_id", input.organizationId);

  revalidatePath(`/app/${input.orgSlug}/appointments`);
  return {
    success:
      result.mode === "dev_fallback"
        ? "Lembrete registrado (modo dev: Resend sem API key)."
        : `Lembrete enviado para ${patient.email}.`,
  };
}
