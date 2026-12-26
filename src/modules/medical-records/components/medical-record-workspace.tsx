"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  recordPatientConsentAction,
  type PatientActionState,
} from "@/modules/patients/application/actions";
import { CONSENT_TYPE_LABELS_PT_BR } from "@/modules/patients/domain/schemas";
import type { ConsentType } from "@/shared/types/database";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import type { OdontogramEntryItem } from "../domain/odontogram";
import { AnamnesisForm, type AnamnesisSnapshot } from "./anamnesis-form";
import {
  ClinicalEvolutionTimeline,
  type ClinicalEvolutionItem,
} from "./clinical-evolution-timeline";
import { OdontogramChart } from "./odontogram-chart";

export interface PatientConsentItem {
  id: string;
  consentType: ConsentType;
  version: string;
  granted: boolean;
  grantedAt: string;
  notes: string | null;
}

const initialConsentState: PatientActionState = {};

export function MedicalRecordWorkspace({
  organizationId,
  orgSlug,
  patientId,
  patientEmail,
  canManagePatients,
  canEditAnamnesis,
  canEditMedicalRecords,
  consents,
  latestAnamnesis,
  odontogramEntries,
  evolutions,
}: {
  organizationId: string;
  orgSlug: string;
  patientId: string;
  patientEmail: string | null;
  canManagePatients: boolean;
  canEditAnamnesis: boolean;
  canEditMedicalRecords: boolean;
  consents: PatientConsentItem[];
  latestAnamnesis: AnamnesisSnapshot | null;
  odontogramEntries: OdontogramEntryItem[];
  evolutions: ClinicalEvolutionItem[];
}) {
  const [consentState, consentAction, consentPending] = useActionState(
    recordPatientConsentAction,
    initialConsentState,
  );

  return (
    <Tabs defaultValue="summary" className="w-full">
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
        <TabsTrigger value="summary">Resumo &amp; LGPD</TabsTrigger>
        <TabsTrigger value="anamnesis">Anamnese</TabsTrigger>
        <TabsTrigger value="odontogram">Odontograma (FDI)</TabsTrigger>
        <TabsTrigger value="evolutions">Evolução Clínica</TabsTrigger>
      </TabsList>

      <TabsContent value="summary" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="size-5 text-primary" />
              Termos e Consentimentos LGPD
            </CardTitle>
            <CardDescription>
              Controle formal de consentimento para dados sensíveis de saúde
              (LGPD Art. 11). E-mail cadastrado: {patientEmail ?? "não informado"}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManagePatients ? (
              <form
                action={consentAction}
                className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/30 p-3"
              >
                <input
                  type="hidden"
                  name="organizationId"
                  value={organizationId}
                />
                <input type="hidden" name="orgSlug" value={orgSlug} />
                <input type="hidden" name="patientId" value={patientId} />
                <input type="hidden" name="granted" value="true" />
                <div className="min-w-[240px] flex-1 space-y-1.5">
                  <label
                    htmlFor="consentType"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Tipo de termo
                  </label>
                  <select
                    id="consentType"
                    name="consentType"
                    defaultValue="data_processing"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                  >
                    {Object.entries(CONSENT_TYPE_LABELS_PT_BR).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <Button type="submit" disabled={consentPending}>
                  {consentPending ? "Registrando..." : "Registrar consentimento"}
                </Button>
                {consentState.error ? (
                  <Alert variant="destructive" className="w-full">
                    <AlertCircle className="size-4" />
                    <AlertDescription>{consentState.error}</AlertDescription>
                  </Alert>
                ) : null}
                {consentState.success ? (
                  <Alert variant="success" className="w-full">
                    <CheckCircle2 className="size-4" />
                    <AlertDescription>{consentState.success}</AlertDescription>
                  </Alert>
                ) : null}
              </form>
            ) : null}

            {consents.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum consentimento registrado ainda.
              </p>
            ) : (
              <ul className="space-y-2">
                {consents.map((consent) => (
                  <li
                    key={consent.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {CONSENT_TYPE_LABELS_PT_BR[consent.consentType]}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Versão {consent.version} ·{" "}
                        {new Date(consent.grantedAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    <Badge variant={consent.granted ? "success" : "warning"}>
                      {consent.granted ? "Concedido" : "Revogado"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="anamnesis">
        <AnamnesisForm
          organizationId={organizationId}
          orgSlug={orgSlug}
          patientId={patientId}
          canEdit={canEditAnamnesis}
          latest={latestAnamnesis}
        />
      </TabsContent>

      <TabsContent value="odontogram">
        <OdontogramChart
          organizationId={organizationId}
          orgSlug={orgSlug}
          patientId={patientId}
          canEdit={canEditMedicalRecords}
          initialEntries={odontogramEntries}
        />
      </TabsContent>

      <TabsContent value="evolutions">
        <ClinicalEvolutionTimeline
          organizationId={organizationId}
          orgSlug={orgSlug}
          patientId={patientId}
          canEdit={canEditMedicalRecords}
          evolutions={evolutions}
        />
      </TabsContent>
    </Tabs>
  );
}
