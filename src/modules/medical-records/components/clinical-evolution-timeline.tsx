"use client";

import { useActionState, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FilePlus2,
  Lock,
  MessageSquarePlus,
} from "lucide-react";
import { toast } from "sonner";
import type { EvolutionStatus } from "@/shared/types/database";
import {
  addEvolutionAddendumAction,
  createClinicalEvolutionAction,
  finalizeClinicalEvolutionAction,
  type MedicalRecordActionState,
} from "../application/actions";
import {
  canAddAddendum,
  canEditEvolution,
} from "../domain/clinical-evolution";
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

export interface EvolutionAddendumItem {
  id: string;
  authorName: string;
  authorCroSnapshot: string;
  reason: string;
  content: string;
  createdAt: string;
}

export interface ClinicalEvolutionItem {
  id: string;
  dentistName: string;
  dentistCroSnapshot: string | null;
  procedureSummary: string;
  clinicalNotes: string;
  toothReferences: number[];
  status: EvolutionStatus;
  finalizedAt: string | null;
  createdAt: string;
  addenda: EvolutionAddendumItem[];
}

const initialState: MedicalRecordActionState = {};

export function ClinicalEvolutionTimeline({
  organizationId,
  orgSlug,
  patientId,
  canEdit,
  evolutions,
}: {
  organizationId: string;
  orgSlug: string;
  patientId: string;
  canEdit: boolean;
  evolutions: ClinicalEvolutionItem[];
}) {
  const [createState, createAction, createPending] = useActionState(
    createClinicalEvolutionAction,
    initialState,
  );
  const [addendumState, addendumAction, addendumPending] = useActionState(
    addEvolutionAddendumAction,
    initialState,
  );
  const [addendumTarget, setAddendumTarget] =
    useState<ClinicalEvolutionItem | null>(null);
  const [isFinalizing, startFinalize] = useTransition();

  const handleFinalize = (evolutionId: string) => {
    startFinalize(async () => {
      const result = await finalizeClinicalEvolutionAction({
        organizationId,
        orgSlug,
        patientId,
        evolutionId,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Evolução finalizada.");
    });
  };

  return (
    <div className="space-y-6">
      {canEdit ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FilePlus2 className="size-5 text-primary" />
              Nova Evolução Clínica
            </CardTitle>
            <CardDescription>
              Após finalizada, a evolução clínica torna-se{" "}
              <strong>imutável</strong> (conformidade CFO). Qualquer correção
              posterior deverá ser feita via adendo de retificação.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createAction} className="space-y-4">
              <input
                type="hidden"
                name="organizationId"
                value={organizationId}
              />
              <input type="hidden" name="orgSlug" value={orgSlug} />
              <input type="hidden" name="patientId" value={patientId} />

              {createState.error ? (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{createState.error}</AlertDescription>
                </Alert>
              ) : null}

              {createState.success ? (
                <Alert variant="success">
                  <CheckCircle2 className="size-4" />
                  <AlertDescription>{createState.success}</AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="procedureSummary">
                    Resumo do procedimento *
                  </Label>
                  <Input
                    id="procedureSummary"
                    name="procedureSummary"
                    placeholder="Ex.: Restauração em resina composta face MO"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toothReferences">Dentes (FDI)</Label>
                  <Input
                    id="toothReferences"
                    name="toothReferences"
                    placeholder="Ex.: 16, 26"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinicalNotes">Descrição clínica *</Label>
                <Textarea
                  id="clinicalNotes"
                  name="clinicalNotes"
                  rows={4}
                  placeholder="Descreva conduta, materiais, anestesia, orientações pós-operatórias..."
                  required
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  name="intent"
                  value="draft"
                  variant="outline"
                  disabled={createPending}
                >
                  Salvar rascunho
                </Button>
                <Button
                  type="submit"
                  name="intent"
                  value="finalize"
                  disabled={createPending}
                >
                  <Lock className="size-4" />
                  Finalizar evolução (imutável)
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-4">
        {evolutions.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Nenhuma evolução clínica registrada para este paciente.
            </CardContent>
          </Card>
        ) : (
          evolutions.map((evolution) => {
            const isEditable = canEditEvolution(evolution.status);
            const allowAddendum = canAddAddendum(evolution.status);

            return (
              <Card key={evolution.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {evolution.procedureSummary}
                      </CardTitle>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span>{evolution.dentistName}</span>
                        {evolution.dentistCroSnapshot ? (
                          <Badge variant="outline" className="text-[10px]">
                            {evolution.dentistCroSnapshot}
                          </Badge>
                        ) : null}
                        <span>
                          {new Date(evolution.createdAt).toLocaleString("pt-BR")}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {evolution.toothReferences.map((tooth) => (
                        <Badge
                          key={tooth}
                          variant="secondary"
                          className="font-mono text-[10px]"
                        >
                          D{tooth}
                        </Badge>
                      ))}
                      {isEditable ? (
                        <Badge variant="warning">Rascunho</Badge>
                      ) : (
                        <Badge variant="success" className="gap-1">
                          <Lock className="size-3" />
                          Finalizada
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {evolution.clinicalNotes}
                  </p>

                  {evolution.addenda.length > 0 ? (
                    <div className="space-y-2 border-l-2 border-primary/40 pl-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Adendos de retificação
                      </p>
                      {evolution.addenda.map((addendum) => (
                        <div
                          key={addendum.id}
                          className="rounded-lg border bg-muted/40 p-3 text-sm"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <strong className="text-foreground">
                              {addendum.reason}
                            </strong>
                            <span>· {addendum.authorName}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {addendum.authorCroSnapshot}
                            </Badge>
                            <span>
                              {new Date(addendum.createdAt).toLocaleString(
                                "pt-BR",
                              )}
                            </span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm">
                            {addendum.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {canEdit ? (
                    <div className="flex flex-wrap gap-2 border-t pt-3">
                      {isEditable ? (
                        <Button
                          size="sm"
                          disabled={isFinalizing}
                          onClick={() => handleFinalize(evolution.id)}
                        >
                          <Lock className="size-3.5" />
                          Finalizar agora
                        </Button>
                      ) : null}
                      {allowAddendum ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setAddendumTarget(evolution)}
                        >
                          <MessageSquarePlus className="size-3.5" />
                          Registrar Adendo / Retificação
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Dialog
        open={addendumTarget !== null}
        onOpenChange={(open) => !open && setAddendumTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Adendo / Retificação</DialogTitle>
            <DialogDescription>
              A evolução original permanecerá preservada. Este adendo será
              anexado com data, autor e CRO/UF.
            </DialogDescription>
          </DialogHeader>
          <form action={addendumAction} className="space-y-4">
            <input type="hidden" name="organizationId" value={organizationId} />
            <input type="hidden" name="orgSlug" value={orgSlug} />
            <input type="hidden" name="patientId" value={patientId} />
            <input
              type="hidden"
              name="evolutionId"
              value={addendumTarget?.id ?? ""}
            />

            {addendumState.error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{addendumState.error}</AlertDescription>
              </Alert>
            ) : null}

            {addendumState.success ? (
              <Alert variant="success">
                <CheckCircle2 className="size-4" />
                <AlertDescription>{addendumState.success}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="addendum-reason">Motivo do adendo *</Label>
              <Input
                id="addendum-reason"
                name="reason"
                placeholder="Ex.: Retificação de lote de anestésico"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="addendum-content">Conteúdo *</Label>
              <Textarea
                id="addendum-content"
                name="content"
                rows={4}
                placeholder="Descreva a retificação ou complementação clínica..."
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddendumTarget(null)}
              >
                Fechar
              </Button>
              <Button type="submit" disabled={addendumPending}>
                {addendumPending ? "Salvando..." : "Salvar adendo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
