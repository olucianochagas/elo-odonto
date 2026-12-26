"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/shared/config/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { loginSchema, signupSchema } from "../domain/schemas";

export interface AuthActionState {
  error?: string;
  success?: string;
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase ainda não está configurado neste ambiente. Preencha o arquivo .env.local com base no .env.example.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "E-mail ou senha inválidos. Verifique suas credenciais." };
  }

  const nextPath = formData.get("next");
  if (
    typeof nextPath === "string" &&
    nextPath.startsWith("/app") &&
    !nextPath.startsWith("//")
  ) {
    redirect(nextPath);
  }

  redirect("/app");
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase ainda não está configurado neste ambiente. Preencha o arquivo .env.local com base no .env.example.",
    };
  }

  const parsed = signupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    organizationName: formData.get("organizationName"),
    organizationSlug: formData.get("organizationSlug"),
    croNumber: formData.get("croNumber") || undefined,
    croUf: formData.get("croUf") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        cro_number: parsed.data.croNumber ?? "",
        cro_uf: parsed.data.croUf ?? "",
      },
    },
  });

  if (authError) {
    return { error: authError.message };
  }

  if (!authData.session) {
    return {
      success:
        "Conta criada! Confirme seu e-mail para ativar o acesso e concluir a criação da clínica.",
    };
  }

  const { data: org, error: orgError } = await supabase.rpc(
    "create_organization_with_owner",
    {
      org_name: parsed.data.organizationName,
      org_slug: parsed.data.organizationSlug,
      unit_name: "Unidade Principal",
    },
  );

  if (orgError || !org) {
    return {
      error:
        orgError?.message ??
        "Conta criada, mas não foi possível criar a clínica. Tente outro identificador (slug).",
    };
  }

  redirect(`/app/${org.slug}`);
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
