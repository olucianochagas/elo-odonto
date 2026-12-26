import { Suspense } from "react";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import {
  TeamManagement,
  type TeamMemberItem,
} from "@/modules/organizations/components/team-management";
import { canManageTeam } from "@/modules/organizations/domain/roles";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function TeamPageContent({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from("organization_memberships")
    .select(
      "id, role, status, profiles ( full_name, email, cro_number, cro_uf, specialty )",
    )
    .eq("organization_id", ctx.activeOrganization.id)
    .eq("status", "active");

  const members: TeamMemberItem[] = (rows ?? []).map((row) => {
    const profile = row.profiles as unknown as {
      full_name: string;
      email: string;
      cro_number: string | null;
      cro_uf: string | null;
      specialty: string | null;
    } | null;

    return {
      id: row.id,
      role: row.role,
      status: row.status,
      fullName: profile?.full_name ?? "Profissional",
      email: profile?.email ?? "",
      croNumber: profile?.cro_number ?? null,
      croUf: profile?.cro_uf ?? null,
      specialty: profile?.specialty ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Equipe e Acessos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gerencie os profissionais vinculados a {ctx.activeOrganization.name}.
        </p>
      </div>

      <TeamManagement
        organizationId={ctx.activeOrganization.id}
        orgSlug={ctx.activeOrganization.slug}
        organizationName={ctx.activeOrganization.name}
        canInvite={canManageTeam(ctx.activeRole)}
        members={members}
      />
    </div>
  );
}

export default function TeamPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <TeamPageContent params={params} />
    </Suspense>
  );
}
