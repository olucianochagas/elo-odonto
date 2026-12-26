"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canManagePatients } from "@/modules/organizations/domain/roles";
import { isSupabaseConfigured } from "@/shared/config/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { patientConsentSchema, patientSchema } from "../domain/schemas";

export interface PatientActionState {
  error?: string;
  success?: string;
}

export async function createPatientAction(
  _prevState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");

  const parsed = patientSchema.safeParse({
    fullName: formData.get("fullName"),
    cpf: formData.get("cpf") || undefined,
    birthDate: formData.get("birthDate") || undefined,
    sex: formData.get("sex") || "undisclosed",
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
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
    return { error: "Você não tem permissão para cadastrar pacientes." };
  }

  const { data: patient, error } = await supabase
    .from("patients")
    .insert({
      organization_id: organizationId,
      full_name: parsed.data.fullName,
      cpf: parsed.data.cpf ?? null,
      birth_date: parsed.data.birthDate ?? null,
      sex: parsed.data.sex,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !patient) {
    return {
      error:
        error?.code === "23505"
          ? "Já existe um paciente cadastrado com este CPF nesta clínica."
          : (error?.message ?? "Não foi possível cadastrar o paciente."),
    };
  }

  const grantLgpd = formData.get("grantLgpd") === "on";
  if (grantLgpd) {
    await supabase.from("patient_consents").insert({
      organization_id: organizationId,
      patient_id: patient.id,
      consent_type: "data_processing",
      version: "1.0",
      granted: true,
      collected_by: user.id,
      notes: "Consentimento coletado no cadastro inicial.",
    });
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "patient",
    entity_id: patient.id,
    action: "created",
    metadata: { full_name: parsed.data.fullName },
  });

  revalidatePath(`/app/${orgSlug}/patients`);
  redirect(`/app/${orgSlug}/patients/${patient.id}`);
}

export async function recordPatientConsentAction(
  _prevState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const patientId = String(formData.get("patientId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");

  const parsed = patientConsentSchema.safeParse({
    consentType: formData.get("consentType"),
    version: formData.get("version") || "1.0",
    granted: formData.get("granted") === "true",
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
    return { error: "Você não tem permissão para registrar consentimentos." };
  }

  const { error } = await supabase.from("patient_consents").insert({
    organization_id: organizationId,
    patient_id: patientId,
    consent_type: parsed.data.consentType,
    version: parsed.data.version,
    granted: parsed.data.granted,
    revoked_at: parsed.data.granted ? null : new Date().toISOString(),
    collected_by: user.id,
    notes: parsed.data.notes ?? null,
  });

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "patient_consent",
    entity_id: patientId,
    action: parsed.data.granted ? "granted" : "revoked",
    metadata: { consent_type: parsed.data.consentType },
  });

  revalidatePath(`/app/${orgSlug}/patients/${patientId}`);
  return { success: "Registro de consentimento LGPD salvo com sucesso." };
}
