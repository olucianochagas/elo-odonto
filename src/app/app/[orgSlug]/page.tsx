import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  FileText,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { formatCentsBrl, summarizeFinancialCashflow } from "@/modules/financial/domain/money";
import { getTenantContextOrRedirect } from "@/modules/organizations/application/tenant-context";
import { ROLE_LABELS_PT_BR } from "@/modules/organizations/domain/roles";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function OrgDashboardContent({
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
    { count: patientCount },
    { count: appointmentCount },
    { count: evolutionCount },
    { count: teamCount },
    { data: txRows },
  ] = await Promise.all([
    supabase
      .from("patients")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .is("archived_at", null),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .not("status", "in", "(cancelled,no_show)"),
    supabase
      .from("clinical_evolutions")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId),
    supabase
      .from("organization_memberships")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .eq("status", "active"),
    supabase
      .from("financial_transactions")
      .select("type, status, amount_cents")
      .eq("organization_id", orgId),
  ]);

  const cashflow = summarizeFinancialCashflow(
    (txRows ?? []).map((tx) => ({
      type: tx.type,
      status: tx.status,
      amountCents: tx.amount_cents,
    })),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {ctx.activeOrganization.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Painel operacional da clínica · Perfil:{" "}
            <Badge variant="secondary" className="ml-1">
              {ROLE_LABELS_PT_BR[ctx.activeRole]}
            </Badge>
          </p>
        </div>
        <Button asChild>
          <Link href={`/app/${orgSlug}/patients/new`}>
            <UserPlus className="size-4" />
            Novo paciente
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pacientes ativos</CardDescription>
            <CardTitle className="text-3xl">{patientCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href={`/app/${orgSlug}/patients`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Ver prontuários <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Consultas agendadas</CardDescription>
            <CardTitle className="text-3xl">{appointmentCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href={`/app/${orgSlug}/appointments`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Abrir agenda <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Receita recebida</CardDescription>
            <CardTitle className="text-2xl text-emerald-700 dark:text-emerald-400">
              {formatCentsBrl(cashflow.receivedCents)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href={`/app/${orgSlug}/financial`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Ver financeiro <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Evoluções / Equipe</CardDescription>
            <CardTitle className="text-3xl">
              {evolutionCount ?? 0}{" "}
              <span className="text-base font-normal text-muted-foreground">
                · {teamCount ?? 0} prof.
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <FileText className="size-3" /> Imutáveis pós-fechamento
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4 text-primary" />
              Agenda Inteligente
            </CardTitle>
            <CardDescription>
              Controle de cadeiras, prevenção de conflitos e lembretes por e-mail.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/app/${orgSlug}/appointments`}>Abrir agenda</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" />
              Prontuário (CFO/LGPD)
            </CardTitle>
            <CardDescription>
              Anamnese com alertas fixos, odontograma FDI e evolução imutável.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/app/${orgSlug}/patients`}>Abrir pacientes</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="size-4 text-primary" />
              Financeiro &amp; Planos
            </CardTitle>
            <CardDescription>
              Fluxo de caixa, contas a pagar/receber e planos de tratamento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/app/${orgSlug}/financial`}>Abrir financeiro</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4 text-primary" />
              Equipe e Acessos
            </CardTitle>
            <CardDescription>
              Convites via Resend, papéis RBAC e registro CRO/UF.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" size="sm">
              <Link href={`/app/${orgSlug}/team`}>Gerenciar equipe</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function OrgDashboardPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <OrgDashboardContent params={params} />
    </Suspense>
  );
}
