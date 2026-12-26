"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPlus,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";
import type {
  FinancialTransactionStatus,
  FinancialTransactionType,
  PaymentMethod,
  TreatmentPlanStatus,
} from "@/shared/types/database";
import {
  createFinancialTransactionAction,
  createTreatmentPlanAction,
  markTransactionPaidAction,
  updateTreatmentPlanStatusAction,
  type FinancialActionState,
} from "../application/actions";
import {
  formatCentsBrl,
  summarizeFinancialCashflow,
} from "../domain/money";
import {
  PAYMENT_METHOD_LABELS_PT_BR,
  TRANSACTION_STATUS_LABELS_PT_BR,
  TREATMENT_PLAN_STATUS_LABELS_PT_BR,
} from "../domain/schemas";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";

export interface FinancialTransactionItem {
  id: string;
  type: FinancialTransactionType;
  category: string;
  description: string;
  amountCents: number;
  dueDate: string;
  paymentMethod: PaymentMethod | null;
  status: FinancialTransactionStatus;
  patientName: string | null;
}

export interface TreatmentPlanItemSummary {
  id: string;
  title: string;
  patientName: string;
  status: TreatmentPlanStatus;
  totalCents: number;
  discountCents: number;
  createdAt: string;
}

const initialState: FinancialActionState = {};

export function FinancialWorkspace({
  organizationId,
  orgSlug,
  canManageFinance,
  canManagePlans,
  patients,
  transactions,
  plans,
}: {
  organizationId: string;
  orgSlug: string;
  canManageFinance: boolean;
  canManagePlans: boolean;
  patients: Array<{ id: string; label: string }>;
  transactions: FinancialTransactionItem[];
  plans: TreatmentPlanItemSummary[];
}) {
  const [txOpen, setTxOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [txState, txAction, txPending] = useActionState(
    createFinancialTransactionAction,
    initialState,
  );
  const [planState, planAction, planPending] = useActionState(
    createTreatmentPlanAction,
    initialState,
  );
  const [isUpdating, startTransition] = useTransition();

  const summary = useMemo(
    () => summarizeFinancialCashflow(transactions),
    [transactions],
  );

  const handleMarkPaid = (transactionId: string) => {
    startTransition(async () => {
      const res = await markTransactionPaidAction({
        organizationId,
        orgSlug,
        transactionId,
      });
      if (res.error) toast.error(res.error);
      else toast.success(res.success ?? "Baixa registrada.");
    });
  };

  const handleApprovePlan = (planId: string) => {
    startTransition(async () => {
      const res = await updateTreatmentPlanStatusAction({
        organizationId,
        orgSlug,
        planId,
        status: "approved",
      });
      if (res.error) toast.error(res.error);
      else toast.success(res.success ?? "Plano aprovado.");
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Receita recebida</CardDescription>
            <CardTitle className="text-2xl text-emerald-700 dark:text-emerald-400">
              {formatCentsBrl(summary.receivedCents)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>A receber</CardDescription>
            <CardTitle className="text-2xl text-primary">
              {formatCentsBrl(summary.receivableCents)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Despesas pagas</CardDescription>
            <CardTitle className="text-2xl text-destructive">
              {formatCentsBrl(summary.expensesPaidCents)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Saldo realizado</CardDescription>
            <CardTitle className="text-2xl">
              {formatCentsBrl(summary.balanceCents)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="cashflow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="cashflow">Fluxo de Caixa</TabsTrigger>
            <TabsTrigger value="plans">Planos de Tratamento</TabsTrigger>
          </TabsList>

          <div className="flex gap-2">
            {canManagePlans ? (
              <Button variant="outline" onClick={() => setPlanOpen(true)}>
                <ClipboardPlus className="size-4" />
                Novo plano
              </Button>
            ) : null}
            {canManageFinance ? (
              <Button onClick={() => setTxOpen(true)}>
                <PlusCircle className="size-4" />
                Novo lançamento
              </Button>
            ) : null}
          </div>
        </div>

        <TabsContent value="cashflow">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Lançamentos Financeiros</CardTitle>
              <CardDescription>
                Contas a pagar e receber com trilha de auditoria.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-8 text-center text-muted-foreground"
                      >
                        Nenhum lançamento registrado.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <div className="font-medium">{tx.description}</div>
                          {tx.patientName ? (
                            <div className="text-xs text-muted-foreground">
                              {tx.patientName}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {tx.category}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {tx.dueDate}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {tx.paymentMethod
                            ? PAYMENT_METHOD_LABELS_PT_BR[tx.paymentMethod]
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              tx.status === "paid"
                                ? "success"
                                : tx.status === "overdue"
                                  ? "destructive"
                                  : "warning"
                            }
                          >
                            {TRANSACTION_STATUS_LABELS_PT_BR[tx.status]}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono font-medium ${
                            tx.type === "income"
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-destructive"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}{" "}
                          {formatCentsBrl(tx.amountCents)}
                        </TableCell>
                        <TableCell className="text-right">
                          {canManageFinance && tx.status === "pending" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isUpdating}
                              onClick={() => handleMarkPaid(tx.id)}
                            >
                              Baixar
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Planos de Tratamento</CardTitle>
              <CardDescription>
                Orçamentos odontológicos vinculados aos pacientes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {plans.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum plano de tratamento cadastrado.
                </p>
              ) : (
                plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                  >
                    <div>
                      <p className="font-semibold">{plan.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {plan.patientName} ·{" "}
                        {new Date(plan.createdAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold">
                        {formatCentsBrl(plan.totalCents)}
                      </span>
                      <Badge
                        variant={
                          plan.status === "approved" ||
                          plan.status === "completed"
                            ? "success"
                            : "secondary"
                        }
                      >
                        {TREATMENT_PLAN_STATUS_LABELS_PT_BR[plan.status]}
                      </Badge>
                      {canManagePlans &&
                      (plan.status === "draft" ||
                        plan.status === "presented") ? (
                        <Button
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => handleApprovePlan(plan.id)}
                        >
                          Aprovar
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Transaction Modal */}
      <Dialog open={txOpen} onOpenChange={setTxOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo lançamento financeiro</DialogTitle>
            <DialogDescription>
              Registre receitas de tratamentos ou despesas operacionais da
              clínica.
            </DialogDescription>
          </DialogHeader>
          <form action={txAction} className="space-y-4">
            <input type="hidden" name="organizationId" value={organizationId} />
            <input type="hidden" name="orgSlug" value={orgSlug} />

            {txState.error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{txState.error}</AlertDescription>
              </Alert>
            ) : null}
            {txState.success ? (
              <Alert variant="success">
                <CheckCircle2 className="size-4" />
                <AlertDescription>{txState.success}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tx-type">Tipo</Label>
                <select
                  id="tx-type"
                  name="type"
                  defaultValue="income"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="income">Receita</option>
                  <option value="expense">Despesa</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-amount">Valor (R$) *</Label>
                <Input
                  id="tx-amount"
                  name="amount"
                  placeholder="350,00"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-description">Descrição *</Label>
                <Input
                  id="tx-description"
                  name="description"
                  placeholder="Ex.: Pagamento restauração dente 16"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-category">Categoria *</Label>
                <Input
                  id="tx-category"
                  name="category"
                  placeholder="Consultas / Materiais"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-due">Vencimento *</Label>
                <Input id="tx-due" name="dueDate" type="date" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-method">Forma de pagamento</Label>
                <select
                  id="tx-method"
                  name="paymentMethod"
                  defaultValue="pix"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS_PT_BR).map(
                    ([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-status">Situação</Label>
                <select
                  id="tx-status"
                  name="status"
                  defaultValue="pending"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="pending">Pendente</option>
                  <option value="paid">Pago</option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTxOpen(false)}
              >
                Fechar
              </Button>
              <Button type="submit" disabled={txPending}>
                {txPending ? "Salvando..." : "Registrar lançamento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Treatment Plan Modal */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo plano de tratamento</DialogTitle>
            <DialogDescription>
              Crie um orçamento vinculado ao prontuário do paciente.
            </DialogDescription>
          </DialogHeader>
          <form action={planAction} className="space-y-4">
            <input type="hidden" name="organizationId" value={organizationId} />
            <input type="hidden" name="orgSlug" value={orgSlug} />

            {planState.error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{planState.error}</AlertDescription>
              </Alert>
            ) : null}
            {planState.success ? (
              <Alert variant="success">
                <CheckCircle2 className="size-4" />
                <AlertDescription>{planState.success}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="plan-patient">Paciente *</Label>
                <select
                  id="plan-patient"
                  name="patientId"
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="">Selecionar paciente...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="plan-title">Título do plano *</Label>
                <Input
                  id="plan-title"
                  name="title"
                  placeholder="Plano Restaurador e Profilaxia"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="plan-proc">Procedimento principal *</Label>
                <Input
                  id="plan-proc"
                  name="procedureName"
                  placeholder="Restauração em resina composta"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan-tooth">Dente (FDI opcional)</Label>
                <Input id="plan-tooth" name="toothFdi" placeholder="16" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan-price">Valor (R$) *</Label>
                <Input
                  id="plan-price"
                  name="unitPrice"
                  placeholder="480,00"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="plan-discount">Desconto (R$)</Label>
                <Input
                  id="plan-discount"
                  name="discount"
                  defaultValue="0,00"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPlanOpen(false)}
              >
                Fechar
              </Button>
              <Button type="submit" disabled={planPending}>
                {planPending ? "Criando..." : "Salvar plano"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
