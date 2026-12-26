import { Suspense } from "react";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import { canManagePatients } from "@/modules/organizations/domain/roles";
import {
  PatientList,
  type PatientListItem,
} from "@/modules/patients/components/patient-list";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function PatientsPageContent({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  const supabase = await createSupabaseServerClient();
  const [{ data: patientsRows }, { data: consentsRows }] = await Promise.all([
    supabase
      .from("patients")
      .select("id, full_name, cpf, birth_date, phone, email")
      .eq("organization_id", ctx.activeOrganization.id)
      .is("archived_at", null)
      .order("full_name", { ascending: true }),
    supabase
      .from("patient_consents")
      .select("patient_id, granted")
      .eq("organization_id", ctx.activeOrganization.id)
      .eq("consent_type", "data_processing")
      .eq("granted", true),
  ]);

  const consentedSet = new Set((consentsRows ?? []).map((c) => c.patient_id));

  const patients: PatientListItem[] = (patientsRows ?? []).map((row) => ({
    id: row.id,
    fullName: row.full_name,
    cpf: row.cpf,
    birthDate: row.birth_date,
    phone: row.phone,
    email: row.email,
    hasLgpdConsent: consentedSet.has(row.id),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pacientes e Prontuários
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cadastro centralizado e prontuário eletrônico odontológico de{" "}
          {ctx.activeOrganization.name}.
        </p>
      </div>

      <PatientList
        orgSlug={ctx.activeOrganization.slug}
        canCreate={canManagePatients(ctx.activeRole)}
        patients={patients}
      />
    </div>
  );
}

export default function PatientsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <PatientsPageContent params={params} />
    </Suspense>
  );
}
