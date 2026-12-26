import { Suspense } from "react";
import { redirect } from "next/navigation";
import { resolveDefaultOrganizationSlug } from "@/modules/organizations/application/tenant-context";
import { SupabaseSetupNotice } from "@/shared/components/supabase-setup-notice";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function AppRedirectResolver() {
  const result = await resolveDefaultOrganizationSlug();

  if (result === "not_configured") {
    return <SupabaseSetupNotice />;
  }
  if (result === "unauthenticated") {
    redirect("/login");
  }
  if (result === "no_org") {
    redirect("/signup?onboarding=1");
  }

  redirect(`/app/${result}`);
}

export default function AppIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-4 p-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      }
    >
      <AppRedirectResolver />
    </Suspense>
  );
}
