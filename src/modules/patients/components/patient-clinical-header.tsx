import {
  AlertTriangle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { calculateAgeYears, formatCpf } from "../domain/cpf";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";

export interface PatientHeaderData {
  fullName: string;
  cpf: string | null;
  birthDate: string | null;
  phone: string | null;
  hasLgpdConsent: boolean;
  clinicalAlerts: string[];
}

export function PatientClinicalHeader({
  patient,
}: {
  patient: PatientHeaderData;
}) {
  const age = calculateAgeYears(patient.birthDate);

  return (
    <section
      aria-label="Cabeçalho clínico do paciente"
      className="sticky top-16 z-10 space-y-3 rounded-xl border bg-card/95 p-4 shadow-xs backdrop-blur"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <User className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {patient.fullName}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {age !== null ? <span>{age} anos</span> : null}
              {patient.cpf ? (
                <span className="font-mono">CPF {formatCpf(patient.cpf)}</span>
              ) : null}
              {patient.phone ? (
                <span className="inline-flex items-center gap-1">
                  <Phone className="size-3" />
                  {patient.phone}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {patient.hasLgpdConsent ? (
            <Badge variant="success" className="gap-1">
              <ShieldCheck className="size-3.5" />
              LGPD consentido
            </Badge>
          ) : (
            <Badge variant="warning" className="gap-1">
              <ShieldAlert className="size-3.5" />
              Consentimento LGPD pendente
            </Badge>
          )}
        </div>
      </div>

      {patient.clinicalAlerts.length > 0 ? (
        <Alert
          variant="destructive"
          data-testid="clinical-alerts-banner"
          aria-live="polite"
        >
          <AlertTriangle className="size-4" />
          <AlertTitle>Alertas clínicos críticos</AlertTitle>
          <AlertDescription className="mt-1.5 flex flex-wrap gap-1.5">
            {patient.clinicalAlerts.map((alert) => (
              <Badge key={alert} variant="destructive">
                {alert}
              </Badge>
            ))}
          </AlertDescription>
        </Alert>
      ) : (
        <p className="text-xs text-muted-foreground">
          Nenhum alerta clínico crítico registrado na anamnese atual.
        </p>
      )}
    </section>
  );
}
