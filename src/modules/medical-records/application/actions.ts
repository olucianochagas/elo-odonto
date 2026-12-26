"use server";

import { revalidatePath } from "next/cache";
import {
  canEditAnamnesis,
  canEditMedicalRecords,
  formatCro,
} from "@/modules/organizations/domain/roles";
import { isSupabaseConfigured } from "@/shared/config/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import type {
  DentitionType,
  OdontogramCondition,
  OdontogramStatus,
  ToothSurface,
} from "@/shared/types/database";
import {
  anamnesisSchema,
  extractClinicalAlerts,
  parseCommaSeparatedList,
} from "../domain/anamnesis";
import {
  canAddAddendum,
  canFinalizeEvolution,
  clinicalEvolutionSchema,
  evolutionAddendumSchema,
  parseToothReferences,
} from "../domain/clinical-evolution";
import { isValidFdiTooth } from "../domain/odontogram";

export interface MedicalRecordActionState {
  error?: string;
  success?: string;
}

export async function saveAnamnesisAction(
  _prevState: MedicalRecordActionState,
  formData: FormData,
): Promise<MedicalRecordActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const patientId = String(formData.get("patientId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");

  const parsed = anamnesisSchema.safeParse({
    allergies: parseCommaSeparatedList(String(formData.get("allergies") ?? "")),
    comorbidities: parseCommaSeparatedList(
      String(formData.get("comorbidities") ?? ""),
    ),
    medications: parseCommaSeparatedList(
      String(formData.get("medications") ?? ""),
    ),
    pregnantOrLactating: formData.get("pregnantOrLactating") === "on",
    smoker: formData.get("smoker") === "on",
    bleedingDisorder: formData.get("bleedingDisorder") === "on",
    anesthesiaReaction: formData.get("anesthesiaReaction") === "on",
    chiefComplaint: String(formData.get("chiefComplaint") ?? ""),
    dentalHistory: String(formData.get("dentalHistory") ?? ""),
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

  if (!membership || !canEditAnamnesis(membership.role)) {
    return { error: "Sem permissão para registrar anamnese." };
  }

  const alerts = extractClinicalAlerts(parsed.data);

  const { data: inserted, error } = await supabase
    .from("anamnesis_records")
    .insert({
      organization_id: organizationId,
      patient_id: patientId,
      allergies: parsed.data.allergies,
      comorbidities: parsed.data.comorbidities,
      medications: parsed.data.medications,
      clinical_alerts: alerts,
      questionnaire: {
        pregnantOrLactating: parsed.data.pregnantOrLactating,
        smoker: parsed.data.smoker,
        bleedingDisorder: parsed.data.bleedingDisorder,
        anesthesiaReaction: parsed.data.anesthesiaReaction,
        chiefComplaint: parsed.data.chiefComplaint,
        dentalHistory: parsed.data.dentalHistory,
      },
      recorded_by: user.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Erro ao salvar anamnese." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "anamnesis_record",
    entity_id: inserted.id,
    action: "created",
    metadata: { patient_id: patientId, alerts_count: alerts.length },
  });

  revalidatePath(`/app/${orgSlug}/patients/${patientId}`);
  return {
    success: "Anamnese salva e alertas clínicos atualizados no cabeçalho.",
  };
}

export async function recordOdontogramEntryAction(
  input: {
    organizationId: string;
    orgSlug: string;
    patientId: string;
    toothFdi: number;
    dentition: DentitionType;
    surface: ToothSurface;
    condition: OdontogramCondition;
    status: OdontogramStatus;
    notes?: string;
  },
): Promise<MedicalRecordActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  if (!isValidFdiTooth(input.toothFdi, input.dentition)) {
    return { error: "Número de dente FDI inválido para a dentição selecionada." };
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

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para alterar o odontograma." };
  }

  const { data: inserted, error } = await supabase
    .from("odontogram_entries")
    .insert({
      organization_id: input.organizationId,
      patient_id: input.patientId,
      tooth_fdi: input.toothFdi,
      dentition: input.dentition,
      surface: input.surface,
      condition: input.condition,
      status: input.status,
      notes: input.notes?.trim() || null,
      recorded_by: user.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Erro ao registrar no odontograma." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_id: user.id,
    entity_type: "odontogram_entry",
    entity_id: inserted.id,
    action: "created",
    metadata: {
      patient_id: input.patientId,
      tooth_fdi: input.toothFdi,
      surface: input.surface,
      condition: input.condition,
    },
  });

  revalidatePath(`/app/${input.orgSlug}/patients/${input.patientId}`);
  return { success: `Registro salvo no dente ${input.toothFdi}.` };
}

export async function createClinicalEvolutionAction(
  _prevState: MedicalRecordActionState,
  formData: FormData,
): Promise<MedicalRecordActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const patientId = String(formData.get("patientId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const finalize = formData.get("intent") === "finalize";

  const parsed = clinicalEvolutionSchema.safeParse({
    procedureSummary: formData.get("procedureSummary"),
    clinicalNotes: formData.get("clinicalNotes"),
    toothReferences: parseToothReferences(
      String(formData.get("toothReferences") ?? ""),
    ),
    finalize,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const [{ data: membership }, { data: profile }] = await Promise.all([
    supabase
      .from("organization_memberships")
      .select("role")
      .eq("organization_id", organizationId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("cro_number, cro_uf")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para registrar evolução clínica." };
  }

  const croSnapshot = formatCro(profile?.cro_number, profile?.cro_uf);

  if (parsed.data.finalize) {
    const check = canFinalizeEvolution("draft", croSnapshot);
    if (!check.allowed) {
      return { error: check.reason };
    }
  }

  const { data: inserted, error } = await supabase
    .from("clinical_evolutions")
    .insert({
      organization_id: organizationId,
      patient_id: patientId,
      dentist_id: user.id,
      dentist_cro_snapshot: croSnapshot,
      procedure_summary: parsed.data.procedureSummary,
      clinical_notes: parsed.data.clinicalNotes,
      tooth_references: parsed.data.toothReferences,
      status: parsed.data.finalize ? "finalized" : "draft",
      finalized_at: parsed.data.finalize ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Erro ao registrar evolução clínica." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "clinical_evolution",
    entity_id: inserted.id,
    action: parsed.data.finalize ? "finalized" : "created_draft",
    metadata: { patient_id: patientId, cro: croSnapshot },
  });

  revalidatePath(`/app/${orgSlug}/patients/${patientId}`);
  return {
    success: parsed.data.finalize
      ? "Evolução clínica finalizada e protegida contra alterações."
      : "Rascunho de evolução clínica salvo.",
  };
}

export async function finalizeClinicalEvolutionAction(input: {
  organizationId: string;
  orgSlug: string;
  patientId: string;
  evolutionId: string;
}): Promise<MedicalRecordActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const [{ data: membership }, { data: profile }, { data: evolution }] =
    await Promise.all([
      supabase
        .from("organization_memberships")
        .select("role")
        .eq("organization_id", input.organizationId)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("cro_number, cro_uf")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("clinical_evolutions")
        .select("id, status")
        .eq("id", input.evolutionId)
        .eq("organization_id", input.organizationId)
        .maybeSingle(),
    ]);

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para finalizar evolução clínica." };
  }

  if (!evolution) return { error: "Evolução clínica não encontrada." };

  const croSnapshot = formatCro(profile?.cro_number, profile?.cro_uf);
  const check = canFinalizeEvolution(evolution.status, croSnapshot);
  if (!check.allowed) {
    return { error: check.reason };
  }

  const { error } = await supabase
    .from("clinical_evolutions")
    .update({
      status: "finalized",
      dentist_cro_snapshot: croSnapshot,
      finalized_at: new Date().toISOString(),
    })
    .eq("id", input.evolutionId)
    .eq("organization_id", input.organizationId)
    .eq("status", "draft");

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_id: user.id,
    entity_type: "clinical_evolution",
    entity_id: input.evolutionId,
    action: "finalized",
    metadata: { patient_id: input.patientId, cro: croSnapshot },
  });

  revalidatePath(`/app/${input.orgSlug}/patients/${input.patientId}`);
  return { success: "Evolução clínica finalizada com sucesso." };
}

export async function addEvolutionAddendumAction(
  _prevState: MedicalRecordActionState,
  formData: FormData,
): Promise<MedicalRecordActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const patientId = String(formData.get("patientId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");

  const parsed = evolutionAddendumSchema.safeParse({
    evolutionId: formData.get("evolutionId"),
    reason: formData.get("reason"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const [{ data: membership }, { data: profile }, { data: evolution }] =
    await Promise.all([
      supabase
        .from("organization_memberships")
        .select("role")
        .eq("organization_id", organizationId)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("cro_number, cro_uf")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("clinical_evolutions")
        .select("id, status")
        .eq("id", parsed.data.evolutionId)
        .eq("organization_id", organizationId)
        .maybeSingle(),
    ]);

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para registrar adendo." };
  }

  if (!evolution || !canAddAddendum(evolution.status)) {
    return {
      error: "Adendos só podem ser adicionados a evoluções já finalizadas.",
    };
  }

  const croSnapshot = formatCro(profile?.cro_number, profile?.cro_uf);
  if (!croSnapshot) {
    return {
      error: "CRO/UF do profissional é obrigatório para registrar um adendo.",
    };
  }

  const { data: inserted, error } = await supabase
    .from("clinical_evolution_addenda")
    .insert({
      organization_id: organizationId,
      evolution_id: parsed.data.evolutionId,
      author_id: user.id,
      author_cro_snapshot: croSnapshot,
      reason: parsed.data.reason,
      content: parsed.data.content,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Erro ao salvar adendo." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "clinical_evolution_addendum",
    entity_id: inserted.id,
    action: "created",
    metadata: {
      patient_id: patientId,
      evolution_id: parsed.data.evolutionId,
      cro: croSnapshot,
    },
  });

  revalidatePath(`/app/${orgSlug}/patients/${patientId}`);
  return { success: "Adendo de retificação registrado com sucesso." };
}
