"use server";

import { revalidatePath } from "next/cache";
import {
  canEditMedicalRecords,
  canManagePatients,
} from "@/modules/organizations/domain/roles";
import { isSupabaseConfigured } from "@/shared/config/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import type { TreatmentPlanStatus } from "@/shared/types/database";
import { parseBrlToCents } from "../domain/money";
import {
  financialTransactionSchema,
  treatmentPlanSchema,
} from "../domain/schemas";

export interface FinancialActionState {
  error?: string;
  success?: string;
}

export async function createTreatmentPlanAction(
  _prevState: FinancialActionState,
  formData: FormData,
): Promise<FinancialActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const unitPriceCents = parseBrlToCents(String(formData.get("unitPrice") ?? ""));
  const discountCents = parseBrlToCents(String(formData.get("discount") ?? "0"));
  const toothRaw = String(formData.get("toothFdi") ?? "").trim();

  const parsed = treatmentPlanSchema.safeParse({
    patientId: formData.get("patientId"),
    title: formData.get("title"),
    procedureName: formData.get("procedureName"),
    toothFdi: toothRaw ? Number(toothRaw) : null,
    unitPriceCents,
    discountCents,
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

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para criar planos de tratamento." };
  }

  const totalCents = Math.max(
    0,
    parsed.data.unitPriceCents - parsed.data.discountCents,
  );

  const { data: plan, error } = await supabase
    .from("treatment_plans")
    .insert({
      organization_id: organizationId,
      patient_id: parsed.data.patientId,
      dentist_id: user.id,
      title: parsed.data.title,
      status: "presented",
      total_cents: totalCents,
      discount_cents: parsed.data.discountCents,
      notes: parsed.data.notes ?? null,
    })
    .select("id")
    .single();

  if (error || !plan) {
    return { error: error?.message ?? "Erro ao criar plano de tratamento." };
  }

  await supabase.from("treatment_plan_items").insert({
    organization_id: organizationId,
    treatment_plan_id: plan.id,
    procedure_name: parsed.data.procedureName,
    tooth_fdi: parsed.data.toothFdi ?? null,
    quantity: 1,
    unit_price_cents: parsed.data.unitPriceCents,
    status: "pending",
  });

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "treatment_plan",
    entity_id: plan.id,
    action: "created",
    metadata: { total_cents: totalCents },
  });

  revalidatePath(`/app/${orgSlug}/financial`);
  return { success: "Plano de tratamento criado com sucesso." };
}

export async function updateTreatmentPlanStatusAction(input: {
  organizationId: string;
  orgSlug: string;
  planId: string;
  status: TreatmentPlanStatus;
}): Promise<FinancialActionState> {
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

  if (!membership || !canEditMedicalRecords(membership.role)) {
    return { error: "Sem permissão para atualizar planos de tratamento." };
  }

  const { error } = await supabase
    .from("treatment_plans")
    .update({
      status: input.status,
      approved_at:
        input.status === "approved" ? new Date().toISOString() : undefined,
    })
    .eq("id", input.planId)
    .eq("organization_id", input.organizationId);

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_id: user.id,
    entity_type: "treatment_plan",
    entity_id: input.planId,
    action: `status_${input.status}`,
    metadata: { status: input.status },
  });

  revalidatePath(`/app/${input.orgSlug}/financial`);
  return { success: "Status do plano atualizado." };
}

export async function createFinancialTransactionAction(
  _prevState: FinancialActionState,
  formData: FormData,
): Promise<FinancialActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const organizationId = String(formData.get("organizationId") ?? "");
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const amountCents = parseBrlToCents(String(formData.get("amount") ?? ""));

  const parsed = financialTransactionSchema.safeParse({
    type: formData.get("type"),
    category: formData.get("category"),
    description: formData.get("description"),
    amountCents,
    dueDate: formData.get("dueDate"),
    patientId: formData.get("patientId") || null,
    paymentMethod: formData.get("paymentMethod") || null,
    status: formData.get("status") === "paid" ? "paid" : "pending",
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

  if (
    !membership ||
    !canManagePatients(membership.role) ||
    membership.role === "dentist"
  ) {
    return { error: "Sem permissão para lançar transações financeiras." };
  }

  const { data: inserted, error } = await supabase
    .from("financial_transactions")
    .insert({
      organization_id: organizationId,
      patient_id: parsed.data.patientId ?? null,
      type: parsed.data.type,
      category: parsed.data.category,
      description: parsed.data.description,
      amount_cents: parsed.data.amountCents,
      due_date: parsed.data.dueDate,
      payment_method: parsed.data.paymentMethod ?? null,
      status: parsed.data.status,
      paid_at: parsed.data.status === "paid" ? new Date().toISOString() : null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Erro ao registrar lançamento." };
  }

  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: user.id,
    entity_type: "financial_transaction",
    entity_id: inserted.id,
    action: "created",
    metadata: {
      type: parsed.data.type,
      amount_cents: parsed.data.amountCents,
    },
  });

  revalidatePath(`/app/${orgSlug}/financial`);
  return { success: "Lançamento financeiro registrado." };
}

export async function markTransactionPaidAction(input: {
  organizationId: string;
  orgSlug: string;
  transactionId: string;
}): Promise<FinancialActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Usuário não autenticado." };

  const { error } = await supabase
    .from("financial_transactions")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", input.transactionId)
    .eq("organization_id", input.organizationId);

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_id: user.id,
    entity_type: "financial_transaction",
    entity_id: input.transactionId,
    action: "marked_paid",
    metadata: {},
  });

  revalidatePath(`/app/${input.orgSlug}/financial`);
  return { success: "Lançamento baixado como pago." };
}
