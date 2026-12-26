"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, ClipboardList } from "lucide-react";
import {
  saveAnamnesisAction,
  type MedicalRecordActionState,
} from "../application/actions";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";

export interface AnamnesisSnapshot {
  allergies: string[];
  comorbidities: string[];
  medications: string[];
  pregnantOrLactating: boolean;
  smoker: boolean;
  bleedingDisorder: boolean;
  anesthesiaReaction: boolean;
  chiefComplaint: string;
  dentalHistory: string;
  recordedAt: string | null;
}

const initialState: MedicalRecordActionState = {};

export function AnamnesisForm({
  organizationId,
  orgSlug,
  patientId,
  canEdit,
  latest,
}: {
  organizationId: string;
  orgSlug: string;
  patientId: string;
  canEdit: boolean;
  latest: AnamnesisSnapshot | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveAnamnesisAction,
    initialState,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardList className="size-5 text-primary" />
          Anamnese Estruturada
        </CardTitle>
        <CardDescription>
          Cada salvamento gera um novo snapshot histórico (sem sobrescrita). Os
          alertas críticos são fixados automaticamente no cabeçalho do paciente.
          {latest?.recordedAt
            ? ` Última atualização: ${new Date(latest.recordedAt).toLocaleString("pt-BR")}.`
            : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="organizationId" value={organizationId} />
          <input type="hidden" name="orgSlug" value={orgSlug} />
          <input type="hidden" name="patientId" value={patientId} />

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

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="allergies">
                Alergias (separadas por vírgula)
              </Label>
              <Input
                id="allergies"
                name="allergies"
                disabled={!canEdit}
                defaultValue={latest?.allergies.join(", ") ?? ""}
                placeholder="Ex.: Penicilina, Dipirona, Látex"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comorbidities">
                Comorbidades / Condições sistêmicas
              </Label>
              <Input
                id="comorbidities"
                name="comorbidities"
                disabled={!canEdit}
                defaultValue={latest?.comorbidities.join(", ") ?? ""}
                placeholder="Ex.: Hipertensão, Diabetes tipo 2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="medications">Medicações em uso</Label>
              <Input
                id="medications"
                name="medications"
                disabled={!canEdit}
                defaultValue={latest?.medications.join(", ") ?? ""}
                placeholder="Ex.: Losartana 50mg, Varfarina"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 md:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm">
                <input
                  type="checkbox"
                  name="anesthesiaReaction"
                  disabled={!canEdit}
                  defaultChecked={latest?.anesthesiaReaction ?? false}
                  className="size-4 accent-primary"
                />
                Reação prévia à anestesia local
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm">
                <input
                  type="checkbox"
                  name="bleedingDisorder"
                  disabled={!canEdit}
                  defaultChecked={latest?.bleedingDisorder ?? false}
                  className="size-4 accent-primary"
                />
                Distúrbio de coagulação / sangramento
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm">
                <input
                  type="checkbox"
                  name="pregnantOrLactating"
                  disabled={!canEdit}
                  defaultChecked={latest?.pregnantOrLactating ?? false}
                  className="size-4 accent-primary"
                />
                Gestante ou lactante
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm">
                <input
                  type="checkbox"
                  name="smoker"
                  disabled={!canEdit}
                  defaultChecked={latest?.smoker ?? false}
                  className="size-4 accent-primary"
                />
                Tabagista
              </label>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="chiefComplaint">Queixa principal</Label>
              <Textarea
                id="chiefComplaint"
                name="chiefComplaint"
                disabled={!canEdit}
                defaultValue={latest?.chiefComplaint ?? ""}
                placeholder="Relato inicial do paciente..."
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="dentalHistory">Histórico odontológico</Label>
              <Textarea
                id="dentalHistory"
                name="dentalHistory"
                disabled={!canEdit}
                defaultValue={latest?.dentalHistory ?? ""}
                placeholder="Cirurgias anteriores, bruxismo, sensibilidade, tratamentos prévios..."
              />
            </div>
          </div>

          {canEdit ? (
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando anamnese..." : "Salvar snapshot de anamnese"}
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
