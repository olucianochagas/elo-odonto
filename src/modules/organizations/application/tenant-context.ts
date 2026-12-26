import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/shared/config/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import type { Database, OrganizationRole } from "@/shared/types/database";

export type OrganizationRow =
  Database["public"]["Tables"]["organizations"]["Row"];
export type OrganizationUnitRow =
  Database["public"]["Tables"]["organization_units"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export interface UserOrganizationSummary {
  organizationId: string;
  name: string;
  slug: string;
  role: OrganizationRole;
}

export interface TenantContext {
  userId: string;
  email: string;
  profile: ProfileRow | null;
  activeOrganization: OrganizationRow;
  activeRole: OrganizationRole;
  units: OrganizationUnitRow[];
  organizations: UserOrganizationSummary[];
}

export async function getTenantContextOrRedirect(
  orgSlug: string,
): Promise<TenantContext | { notConfigured: true }> {
  if (!isSupabaseConfigured()) {
    return { notConfigured: true };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/app/${orgSlug}`)}`);
  }

  const { data: memberships } = await supabase
    .from("organization_memberships")
    .select(
      "organization_id, role, status, organizations ( id, name, slug, cnpj, phone, email, created_at, updated_at )",
    )
    .eq("user_id", user.id)
    .eq("status", "active");

  const summaries: UserOrganizationSummary[] = [];
  let matchedOrg: OrganizationRow | null = null;
  let matchedRole: OrganizationRole | null = null;

  for (const membership of memberships ?? []) {
    const org = membership.organizations as unknown as OrganizationRow | null;
    if (!org) continue;
    summaries.push({
      organizationId: org.id,
      name: org.name,
      slug: org.slug,
      role: membership.role,
    });
    if (org.slug === orgSlug) {
      matchedOrg = org;
      matchedRole = membership.role;
    }
  }

  if (!matchedOrg || !matchedRole) {
    if (summaries.length > 0) {
      redirect(`/app/${summaries[0].slug}`);
    }
    redirect("/signup?onboarding=1");
  }

  const [{ data: profile }, { data: units }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("organization_units")
      .select("*")
      .eq("organization_id", matchedOrg.id)
      .eq("is_active", true)
      .order("is_primary", { ascending: false })
      .order("name", { ascending: true }),
  ]);

  return {
    userId: user.id,
    email: user.email ?? "",
    profile,
    activeOrganization: matchedOrg,
    activeRole: matchedRole,
    units: units ?? [],
    organizations: summaries,
  };
}

export async function resolveDefaultOrganizationSlug(): Promise<
  string | "not_configured" | "unauthenticated" | "no_org"
> {
  if (!isSupabaseConfigured()) {
    return "not_configured";
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return "unauthenticated";
  }

  const { data: memberships } = await supabase
    .from("organization_memberships")
    .select("organizations ( slug )")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1);

  const firstOrg = memberships?.[0]?.organizations as unknown as {
    slug: string;
  } | null;

  return firstOrg?.slug ?? "no_org";
}
