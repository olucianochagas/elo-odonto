"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { signUpAction, type AuthActionState } from "../application/actions";
import { BRAZILIAN_UFS, slugifyOrganizationName } from "../domain/schemas";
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

const initialState: AuthActionState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(
    signUpAction,
    initialState,
  );
  const [orgSlug, setOrgSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl">Criar conta e clínica</CardTitle>
        <CardDescription>
          Cadastre sua organização odontológica com isolamento multi-tenant e
          prontuário em conformidade com CFO e LGPD.
        </CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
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
              <Label htmlFor="fullName">Nome completo</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="Dra. Ana Souza"
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">E-mail profissional</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="ana@clinica.com.br"
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                placeholder="Mínimo de 8 caracteres"
                required
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="organizationName">Nome da clínica</Label>
              <Input
                id="organizationName"
                name="organizationName"
                placeholder="Clínica Sorriso Integrado"
                required
                onChange={(e) => {
                  if (!slugTouched) {
                    setOrgSlug(slugifyOrganizationName(e.target.value));
                  }
                }}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="organizationSlug">Identificador da clínica (URL)</Label>
              <div className="flex items-center rounded-md border border-input bg-muted/40">
                <span className="px-3 text-xs text-muted-foreground">/app/</span>
                <Input
                  id="organizationSlug"
                  name="organizationSlug"
                  value={orgSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setOrgSlug(slugifyOrganizationName(e.target.value));
                  }}
                  placeholder="clinica-sorriso"
                  className="border-0 bg-background focus-visible:ring-0"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="croNumber">CRO (opcional agora)</Label>
              <Input
                id="croNumber"
                name="croNumber"
                placeholder="Ex.: 123456"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="croUf">UF do CRO</Label>
              <select
                id="croUf"
                name="croUf"
                defaultValue=""
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Selecionar UF</option>
                {BRAZILIAN_UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Criando clínica...
              </>
            ) : (
              "Criar clínica"
            )}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Já possui acesso?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Entrar
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
