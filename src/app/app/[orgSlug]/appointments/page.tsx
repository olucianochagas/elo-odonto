import { Suspense } from "react";
import {
  AppointmentsBoard,
  type AppointmentItem,
} from "@/modules/appointments/components/appointments-board";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import { canManagePatients } from "@/modules/organizations/domain/roles";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function AppointmentsPageContent({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  const supabase = await createSupabaseServerClient();
  const orgId = ctx.activeOrganization.id;

  const [
    { data: appointmentRows },
    { data: patientRows },
    { data: dentistRows },
    { data: chairRows },
  ] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, appointment_type, notes, reminder_sent_at, patients ( full_name, email ), profiles ( full_name ), organization_chairs ( name )",
      )
      .eq("organization_id", orgId)
      .order("starts_at", { ascending: true }),
    supabase
      .from("patients")
      .select("id, full_name")
      .eq("organization_id", orgId)
      .is("archived_at", null)
      .order("full_name", { ascending: true }),
    supabase
      .from("organization_memberships")
      .select("user_id, profiles ( full_name )")
      .eq("organization_id", orgId)
      .eq("status", "active")
      .in("role", ["owner", "admin", "dentist"]),
    supabase
      .from("organization_chairs")
      .select("id, name")
      .eq("organization_id", orgId)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  const appointments: AppointmentItem[] = (appointmentRows ?? []).map((row) => {
    const patient = row.patients as unknown as {
      full_name: string;
      email: string | null;
    } | null;
    const dentist = row.profiles as unknown as { full_name: string } | null;
    const chair = row.organization_chairs as unknown as {
      name: string;
    } | null;

    return {
      id: row.id,
      patientName: patient?.full_name ?? "Paciente",
      patientEmail: patient?.email ?? null,
      dentistName: dentist?.full_name ?? "Profissional",
      chairName: chair?.name ?? null,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
      appointmentType: row.appointment_type,
      notes: row.notes,
      reminderSentAt: row.reminder_sent_at,
    };
  });

  const patients = (patientRows ?? []).map((p) => ({
    id: p.id,
    label: p.full_name,
  }));

  const dentists = (dentistRows ?? []).map((d) => {
    const profile = d.profiles as unknown as { full_name: string } | null;
    return {
      id: d.user_id,
      label: profile?.full_name ?? "Dentista",
    };
  });

  const chairs = (chairRows ?? []).map((c) => ({
    id: c.id,
    label: c.name,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Agenda Inteligente</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestão de consultas por profissional e consultório com detecção de
          conflitos e lembretes via Resend.
        </p>
      </div>

      <AppointmentsBoard
        organizationId={orgId}
        orgSlug={ctx.activeOrganization.slug}
        organizationName={ctx.activeOrganization.name}
        canManage={canManagePatients(ctx.activeRole)}
        appointments={appointments}
        patients={patients}
        dentists={dentists}
        chairs={chairs}
      />
    </div>
  );
}

export default function AppointmentsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AppointmentsPageContent params={params} />
    </Suspense>
  );
}
