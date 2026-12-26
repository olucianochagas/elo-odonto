"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPublicEnv, isSupabaseConfigured } from "@/shared/config/env";
import { sendOrganizationInviteEmail } from "@/shared/lib/email/resend";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import type { OrganizationRole } from "@/shared/types/database";
import {
  canManageTeam,
  ROLE_LABELS_PT_BR,
} from "../domain/roles";

export interface TeamActionState {
  error?: string;
  success?: string;
  devInviteUrl?: string;
}

const inviteSchema = z.object({
  organizationId: z.string().uuid(),
  orgSlug: z.string().min(1),
  organizationName: z.string().min(1),
  email: z.string().trim().email("Informe um e-mail válido."),
  role: z.enum(["owner", "admin", "dentist", "receptionist", "assistant"]),
});

export async function inviteMemberAction(
  _prevState: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase não configurado neste ambiente." };
  }

  const parsed = inviteSchema.safeParse({
    organizationId: formData.get("organizationId"),
    orgSlug: formData.get("orgSlug"),
    organizationName: formData.get("organizationName"),
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Usuário não autenticado." };
  }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("role")
    .eq("organization_id", parsed.data.organizationId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || !canManageTeam(membership.role)) {
    return { error: "Você não tem permissão para convidar membros." };
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresInDays = 7;
  const expiresAt = new Date(
    Date.now() + expiresInDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  const { error: insertError } = await supabase
    .from("organization_invitations")
    .insert({
      organization_id: parsed.data.organizationId,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role as OrganizationRole,
      token_hash: tokenHash,
      invited_by: user.id,
      expires_at: expiresAt,
    });

  if (insertError) {
    return { error: insertError.message };
  }

  await supabase.from("audit_logs").insert({
    organization_id: parsed.data.organizationId,
    actor_id: user.id,
    entity_type: "organization_invitation",
    action: "invited_member",
    metadata: {
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
    },
  });

  const { data: inviterProfile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const inviteUrl = `${getPublicEnv().NEXT_PUBLIC_APP_URL}/invite/${rawToken}`;

  const emailResult = await sendOrganizationInviteEmail({
    recipientEmail: parsed.data.email,
    organizationName: parsed.data.organizationName,
    inviterName: inviterProfile?.full_name ?? "Equipe administrativa",
    roleLabel: ROLE_LABELS_PT_BR[parsed.data.role],
    inviteUrl,
    expiresInDays,
  });

  revalidatePath(`/app/${parsed.data.orgSlug}/team`);

  if (!emailResult.delivered) {
    return {
      error: `Convite registrado, mas o envio de e-mail falhou: ${emailResult.error}`,
    };
  }

  if (emailResult.mode === "dev_fallback") {
    return {
      success:
        "Convite registrado (modo dev: Resend sem API key). Link gerado no log do servidor.",
      devInviteUrl: inviteUrl,
    };
  }

  return {
    success: `Convite enviado com sucesso para ${parsed.data.email}.`,
  };
}
