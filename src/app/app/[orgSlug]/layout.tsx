import { Suspense } from "react";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import { AppShell } from "@/modules/organizations/components/app-shell";
import { SupabaseSetupNotice } from "@/shared/components/supabase-setup-notice";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function OrgShellLoader({
  params,
  children,
}: {
  params: Promise<{ orgSlug: string }>;
  children: React.ReactNode;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);

  if ("notConfigured" in ctx) {
    return <SupabaseSetupNotice />;
  }

  const primaryUnit =
    ctx.units.find((u) => u.is_primary) ?? ctx.units[0] ?? null;

  return (
    <AppShell
      orgSlug={ctx.activeOrganization.slug}
      organizationName={ctx.activeOrganization.name}
      unitName={primaryUnit?.name ?? null}
      userName={ctx.profile?.full_name ?? ctx.email}
      userEmail={ctx.email}
      userRole={ctx.activeRole}
      croNumber={ctx.profile?.cro_number ?? null}
      croUf={ctx.profile?.cro_uf ?? null}
      organizations={ctx.organizations}
    >
      {children}
    </AppShell>
  );
}

export default function OrgLayout({
  params,
  children,
}: {
  params: Promise<{ orgSlug: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen bg-background">
          <div className="hidden w-68 border-r bg-card p-4 md:block">
            <Skeleton className="h-10 w-full" />
            <div className="mt-6 space-y-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
          <div className="flex-1 space-y-4 p-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      }
    >
      <OrgShellLoader params={params}>{children}</OrgShellLoader>
    </Suspense>
  );
}
