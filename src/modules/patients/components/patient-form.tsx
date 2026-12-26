"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  createPatientAction,
  type PatientActionState,
} from "../application/actions";
import { formatCpf } from "../domain/cpf";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

const initialState: PatientActionState = {};

export function PatientForm({
  organizationId,
  orgSlug,
}: {
  organizationId: string;
  orgSlug: string;
}) {
  const [state, formAction, pending] = useActionState(
    createPatientAction,
    initialState,
  );
  const [cpf, setCpf] = useState("");

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Cadastrar novo paciente</CardTitle>
        <CardDescription>
          Os dados são isolados por clínica com trilha de auditoria e retenção
          legal conforme LGPD e CFO.
        </CardDescription>
      </CardHeader>
      <form action={formAction}>
        <input type="hidden" name="organizationId" value={organizationId} />
        <input type="hidden" name="orgSlug" value={orgSlug} />

        <CardContent className="space-y-4">
          {state.error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="fullName">Nome completo *</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="Maria Oliveira"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                name="cpf"
                value={cpf}
                onChange={(e) => setCpf(formatCpf(e.target.value))}
                placeholder="000.000.000-00"
                inputMode="numeric"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthDate">Data de nascimento</Label>
              <Input id="birthDate" name="birthDate" type="date" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone / WhatsApp</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                placeholder="(11) 99999-9999"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sex">Sexo</Label>
              <select
                id="sex"
                name="sex"
                defaultValue="undisclosed"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="undisclosed">Não informado</option>
                <option value="female">Feminino</option>
                <option value="male">Masculino</option>
                <option value="other">Outro</option>
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="maria@exemplo.com.br"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
            <input
              type="checkbox"
              name="grantLgpd"
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <strong className="font-medium">
                Consentimento LGPD coletado (Art. 11)
              </strong>
              <span className="block text-xs text-muted-foreground">
                Confirma que o paciente autorizou o tratamento de dados pessoais
                e de saúde para atendimento odontológico.
              </span>
            </span>
          </label>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button asChild variant="outline">
            <Link href={`/app/${orgSlug}/patients`}>Cancelar</Link>
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Cadastrar paciente"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
