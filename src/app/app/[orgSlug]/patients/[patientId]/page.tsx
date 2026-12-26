import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  MedicalRecordWorkspace,
  type PatientConsentItem,
} from "@/modules/medical-records/components/medical-record-workspace";
import type { AnamnesisSnapshot } from "@/modules/medical-records/components/anamnesis-form";
import type {
  ClinicalEvolutionItem,
  EvolutionAddendumItem,
} from "@/modules/medical-records/components/clinical-evolution-timeline";
import type { OdontogramEntryItem } from "@/modules/medical-records/domain/odontogram";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import {
  canEditAnamnesis,
  canEditMedicalRecords,
  canManagePatients,
} from "@/modules/organizations/domain/roles";
import { PatientClinicalHeader } from "@/modules/patients/components/patient-clinical-header";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function PatientDetailContent({
  params,
}: {
  params: Promise<{ orgSlug: string; patientId: string }>;
}) {
  const { orgSlug, patientId } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  const supabase = await createSupabaseServerClient();
  const orgId = ctx.activeOrganization.id;

  const [
    { data: patient },
    { data: consentRows },
    { data: anamnesisRow },
    { data: odontogramRows },
    { data: evolutionRows },
    { data: addendumRows },
  ] = await Promise.all([
    supabase
      .from("patients")
      .select("id, full_name, cpf, birth_date, phone, email")
      .eq("id", patientId)
      .eq("organization_id", orgId)
      .maybeSingle(),
    supabase
      .from("patient_consents")
      .select("id, consent_type, version, granted, granted_at, notes")
      .eq("organization_id", orgId)
      .eq("patient_id", patientId)
      .order("granted_at", { ascending: false }),
    supabase
      .from("anamnesis_records")
      .select(
        "allergies, comorbidities, medications, clinical_alerts, questionnaire, recorded_at",
      )
      .eq("organization_id", orgId)
      .eq("patient_id", patientId)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("odontogram_entries")
      .select(
        "id, tooth_fdi, dentition, surface, condition, status, notes, recorded_at, superseded_at",
      )
      .eq("organization_id", orgId)
      .eq("patient_id", patientId)
      .order("recorded_at", { ascending: false }),
    supabase
      .from("clinical_evolutions")
      .select(
        "id, dentist_cro_snapshot, procedure_summary, clinical_notes, tooth_references, status, finalized_at, created_at, profiles ( full_name )",
      )
      .eq("organization_id", orgId)
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false }),
    supabase
      .from("clinical_evolution_addenda")
      .select(
        "id, evolution_id, author_cro_snapshot, reason, content, created_at, profiles ( full_name )",
      )
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true }),
  ]);

  if (!patient) {
    notFound();
  }

  const consents: PatientConsentItem[] = (consentRows ?? []).map((row) => ({
    id: row.id,
    consentType: row.consent_type,
    version: row.version,
    granted: row.granted,
    grantedAt: row.granted_at,
    notes: row.notes,
  }));

  const hasLgpdConsent = consents.some(
    (c) => c.consentType === "data_processing" && c.granted,
  );

  const questionnaire = (anamnesisRow?.questionnaire ?? {}) as Record<
    string,
    unknown
  >;

  const latestAnamnesis: AnamnesisSnapshot | null = anamnesisRow
    ? {
        allergies: Array.isArray(anamnesisRow.allergies)
          ? (anamnesisRow.allergies as string[])
          : [],
        comorbidities: Array.isArray(anamnesisRow.comorbidities)
          ? (anamnesisRow.comorbidities as string[])
          : [],
        medications: Array.isArray(anamnesisRow.medications)
          ? (anamnesisRow.medications as string[])
          : [],
        pregnantOrLactating: Boolean(questionnaire.pregnantOrLactating),
        smoker: Boolean(questionnaire.smoker),
        bleedingDisorder: Boolean(questionnaire.bleedingDisorder),
        anesthesiaReaction: Boolean(questionnaire.anesthesiaReaction),
        chiefComplaint:
          typeof questionnaire.chiefComplaint === "string"
            ? questionnaire.chiefComplaint
            : "",
        dentalHistory:
          typeof questionnaire.dentalHistory === "string"
            ? questionnaire.dentalHistory
            : "",
        recordedAt: anamnesisRow.recorded_at,
      }
    : null;

  const odontogramEntries: OdontogramEntryItem[] = (odontogramRows ?? []).map(
    (row) => ({
      id: row.id,
      toothFdi: row.tooth_fdi,
      dentition: row.dentition,
      surface: row.surface,
      condition: row.condition,
      status: row.status,
      notes: row.notes,
      recordedAt: row.recorded_at,
      supersededAt: row.superseded_at,
    }),
  );

  const addendaByEvolution = new Map<string, EvolutionAddendumItem[]>();
  for (const row of addendumRows ?? []) {
    const profile = row.profiles as unknown as { full_name: string } | null;
    const list = addendaByEvolution.get(row.evolution_id) ?? [];
    list.push({
      id: row.id,
      authorName: profile?.full_name ?? "Profissional",
      authorCroSnapshot: row.author_cro_snapshot,
      reason: row.reason,
      content: row.content,
      createdAt: row.created_at,
    });
    addendaByEvolution.set(row.evolution_id, list);
  }

  const evolutions: ClinicalEvolutionItem[] = (evolutionRows ?? []).map(
    (row) => {
      const profile = row.profiles as unknown as { full_name: string } | null;
      return {
        id: row.id,
        dentistName: profile?.full_name ?? "Cirurgião-Dentista",
        dentistCroSnapshot: row.dentist_cro_snapshot,
        procedureSummary: row.procedure_summary,
        clinicalNotes: row.clinical_notes,
        toothReferences: row.tooth_references ?? [],
        status: row.status,
        finalizedAt: row.finalized_at,
        createdAt: row.created_at,
        addenda: addendaByEvolution.get(row.id) ?? [],
      };
    },
  );

  return (
    <div className="space-y-5">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={`/app/${orgSlug}/patients`}>
            <ArrowLeft className="size-4" />
            Voltar para pacientes
          </Link>
        </Button>
      </div>

      <PatientClinicalHeader
        patient={{
          fullName: patient.full_name,
          cpf: patient.cpf,
          birthDate: patient.birth_date,
          phone: patient.phone,
          hasLgpdConsent,
          clinicalAlerts: anamnesisRow?.clinical_alerts ?? [],
        }}
      />

      <MedicalRecordWorkspace
        organizationId={orgId}
        orgSlug={orgSlug}
        patientId={patientId}
        patientEmail={patient.email}
        canManagePatients={canManagePatients(ctx.activeRole)}
        canEditAnamnesis={canEditAnamnesis(ctx.activeRole)}
        canEditMedicalRecords={canEditMedicalRecords(ctx.activeRole)}
        consents={consents}
        latestAnamnesis={latestAnamnesis}
        odontogramEntries={odontogramEntries}
        evolutions={evolutions}
      />
    </div>
  );
}

export default function PatientDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; patientId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <PatientDetailContent params={params} />
    </Suspense>
  );
}
