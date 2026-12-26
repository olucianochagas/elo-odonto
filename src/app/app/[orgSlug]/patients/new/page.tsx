import { Suspense } from "react";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import { PatientForm } from "@/modules/patients/components/patient-form";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function NewPatientContent({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Novo Paciente</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preencha os dados cadastrais básicos e colete o consentimento LGPD.
        </p>
      </div>

      <PatientForm
        organizationId={ctx.activeOrganization.id}
        orgSlug={ctx.activeOrganization.slug}
      />
    </div>
  );
}

export default function NewPatientPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-2xl" />}>
      <NewPatientContent params={params} />
    </Suspense>
  );
}
