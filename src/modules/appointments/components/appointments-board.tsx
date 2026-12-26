"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AppointmentStatus,
  AppointmentType,
} from "@/shared/types/database";
import {
  createAppointmentAction,
  sendAppointmentReminderAction,
  updateAppointmentStatusAction,
  type AppointmentActionState,
} from "../application/actions";
import {
  APPOINTMENT_STATUS_LABELS_PT_BR,
  APPOINTMENT_TYPE_LABELS_PT_BR,
  formatTimeRangePtBr,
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
import { Textarea } from "@/shared/components/ui/textarea";

export interface AppointmentItem {
  id: string;
  patientName: string;
  patientEmail: string | null;
  dentistName: string;
  chairName: string | null;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  appointmentType: AppointmentType;
  notes: string | null;
  reminderSentAt: string | null;
}

export interface SelectOption {
  id: string;
  label: string;
}

const initialState: AppointmentActionState = {};

const STATUS_BADGE_VARIANT: Record<
  AppointmentStatus,
  "default" | "secondary" | "warning" | "success" | "destructive" | "outline"
> = {
  scheduled: "outline",
  confirmed: "success",
  checked_in: "warning",
  in_progress: "default",
  completed: "secondary",
  cancelled: "destructive",
  no_show: "destructive",
};

export function AppointmentsBoard({
  organizationId,
  orgSlug,
  organizationName,
  canManage,
  appointments,
  patients,
  dentists,
  chairs,
}: {
  organizationId: string;
  orgSlug: string;
  organizationName: string;
  canManage: boolean;
  appointments: AppointmentItem[];
  patients: SelectOption[];
  dentists: SelectOption[];
  chairs: SelectOption[];
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    createAppointmentAction,
    initialState,
  );
  const [isUpdating, startTransition] = useTransition();

  const filtered = useMemo(() => {
    if (statusFilter === "all") return appointments;
    return appointments.filter((item) => item.status === statusFilter);
  }, [appointments, statusFilter]);

  const handleStatusChange = (
    appointmentId: string,
    status: AppointmentStatus,
  ) => {
    startTransition(async () => {
      const res = await updateAppointmentStatusAction({
        organizationId,
        orgSlug,
        appointmentId,
        status,
      });
      if (res.error) toast.error(res.error);
      else toast.success(res.success ?? "Status atualizado.");
    });
  };

  const handleSendReminder = (appointmentId: string) => {
    startTransition(async () => {
      const res = await sendAppointmentReminderAction({
        organizationId,
        orgSlug,
        organizationName,
        appointmentId,
      });
      if (res.error) toast.error(res.error);
      else toast.success(res.success ?? "Lembrete enviado.");
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="status-filter" className="text-xs text-muted-foreground">
            Filtrar por status:
          </Label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
          >
            <option value="all">Todos</option>
            {Object.entries(APPOINTMENT_STATUS_LABELS_PT_BR).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
        </div>

        {canManage ? (
          <Button onClick={() => setDialogOpen(true)}>
            <CalendarPlus className="size-4" />
            Nova consulta
          </Button>
        ) : null}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Nenhuma consulta encontrada para o filtro selecionado.
            </CardContent>
          </Card>
        ) : (
          filtered.map((appt) => (
            <Card key={appt.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{appt.patientName}</CardTitle>
                    <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Clock className="size-3.5 text-primary" />
                        {formatTimeRangePtBr(appt.startsAt, appt.endsAt)}
                      </span>
                      <span>{APPOINTMENT_TYPE_LABELS_PT_BR[appt.appointmentType]}</span>
                      <span>{appt.dentistName}</span>
                      {appt.chairName ? <span>· {appt.chairName}</span> : null}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {appt.reminderSentAt ? (
                      <Badge variant="outline" className="text-[10px]">
                        Lembrete enviado
                      </Badge>
                    ) : null}
                    <Badge variant={STATUS_BADGE_VARIANT[appt.status]}>
                      {APPOINTMENT_STATUS_LABELS_PT_BR[appt.status]}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
                <p className="text-xs text-muted-foreground">
                  {appt.notes || "Sem observações adicionais."}
                </p>
                {canManage &&
                appt.status !== "cancelled" &&
                appt.status !== "completed" ? (
                  <div className="flex flex-wrap gap-2">
                    {appt.status === "scheduled" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(appt.id, "confirmed")}
                      >
                        Confirmar
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(appt.id, "completed")}
                    >
                      Concluir
                    </Button>
                    {appt.patientEmail ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isUpdating}
                        onClick={() => handleSendReminder(appt.id)}
                      >
                        <Bell className="size-3.5" />
                        Enviar lembrete
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(appt.id, "cancelled")}
                    >
                      Cancelar
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Agendar nova consulta</DialogTitle>
            <DialogDescription>
              Conflitos de horário por dentista e cadeira são validados
              automaticamente.
            </DialogDescription>
          </DialogHeader>

          <form action={formAction} className="space-y-4">
            <input type="hidden" name="organizationId" value={organizationId} />
            <input type="hidden" name="orgSlug" value={orgSlug} />

            {state.error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}

            {state.success ? (
              <Alert variant="success">
                <CheckCircle2 className="size-4" />
                <AlertDescription>{state.success}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="appt-patient">Paciente *</Label>
                <select
                  id="appt-patient"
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

              <div className="space-y-2">
                <Label htmlFor="appt-dentist">Dentista *</Label>
                <select
                  id="appt-dentist"
                  name="dentistId"
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="">Selecionar profissional...</option>
                  {dentists.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="appt-chair">Cadeira / Consultório</Label>
                <select
                  id="appt-chair"
                  name="chairId"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="">Sem cadeira definida</option>
                  {chairs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="appt-starts">Data e hora de início *</Label>
                <Input
                  id="appt-starts"
                  name="startsAt"
                  type="datetime-local"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="appt-duration">Duração (minutos)</Label>
                <select
                  id="appt-duration"
                  name="durationMinutes"
                  defaultValue="60"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  <option value="30">30 min</option>
                  <option value="45">45 min</option>
                  <option value="60">60 min</option>
                  <option value="90">90 min</option>
                  <option value="120">120 min</option>
                </select>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="appt-type">Tipo de atendimento</Label>
                <select
                  id="appt-type"
                  name="appointmentType"
                  defaultValue="evaluation"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                >
                  {Object.entries(APPOINTMENT_TYPE_LABELS_PT_BR).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="appt-notes">Observações</Label>
                <Textarea
                  id="appt-notes"
                  name="notes"
                  placeholder="Motivo da consulta, preparo prévio..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Fechar
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Agendando..." : "Confirmar agendamento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
