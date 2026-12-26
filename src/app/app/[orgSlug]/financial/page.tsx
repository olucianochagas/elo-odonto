import { Suspense } from "react";
import {
  FinancialWorkspace,
  type FinancialTransactionItem,
  type TreatmentPlanItemSummary,
} from "@/modules/financial/components/financial-workspace";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import {
  canEditMedicalRecords,
  canManagePatients,
} from "@/modules/organizations/domain/roles";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function FinancialPageContent({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const ctx = await getTenantContextOrRedirect(orgSlug);
  if ("notConfigured" in ctx) return null;

  const supabase = await createSupabaseServerClient();
  const orgId = ctx.activeOrganization.id;

  const [{ data: txRows }, { data: planRows }, { data: patientRows }] =
    await Promise.all([
      supabase
        .from("financial_transactions")
        .select(
          "id, type, category, description, amount_cents, due_date, payment_method, status, patients ( full_name )",
        )
        .eq("organization_id", orgId)
        .order("due_date", { ascending: false }),
      supabase
        .from("treatment_plans")
        .select(
          "id, title, status, total_cents, discount_cents, created_at, patients ( full_name )",
        )
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      supabase
        .from("patients")
        .select("id, full_name")
        .eq("organization_id", orgId)
        .is("archived_at", null)
        .order("full_name", { ascending: true }),
    ]);

  const transactions: FinancialTransactionItem[] = (txRows ?? []).map((row) => {
    const patient = row.patients as unknown as { full_name: string } | null;
    return {
      id: row.id,
      type: row.type,
      category: row.category,
      description: row.description,
      amountCents: row.amount_cents,
      dueDate: row.due_date,
      paymentMethod: row.payment_method,
      status: row.status,
      patientName: patient?.full_name ?? null,
    };
  });

  const plans: TreatmentPlanItemSummary[] = (planRows ?? []).map((row) => {
    const patient = row.patients as unknown as { full_name: string } | null;
    return {
      id: row.id,
      title: row.title,
      patientName: patient?.full_name ?? "Paciente",
      status: row.status,
      totalCents: row.total_cents,
      discountCents: row.discount_cents,
      createdAt: row.created_at,
    };
  });

  const patients = (patientRows ?? []).map((p) => ({
    id: p.id,
    label: p.full_name,
  }));

  const canManageFinance =
    canManagePatients(ctx.activeRole) && ctx.activeRole !== "dentist";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Financeiro &amp; Planos de Tratamento
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Orçamentos clínicos, contas a receber e pagar e fluxo de caixa de{" "}
          {ctx.activeOrganization.name}.
        </p>
      </div>

      <FinancialWorkspace
        organizationId={orgId}
        orgSlug={ctx.activeOrganization.slug}
        canManageFinance={canManageFinance}
        canManagePlans={canEditMedicalRecords(ctx.activeRole)}
        patients={patients}
        transactions={transactions}
        plans={plans}
      />
    </div>
  );
}

export default function FinancialPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <FinancialPageContent params={params} />
    </Suspense>
  );
}
