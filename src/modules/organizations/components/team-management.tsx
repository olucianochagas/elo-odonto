"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, MailPlus } from "lucide-react";
import type { OrganizationRole } from "@/shared/types/database";
import {
  inviteMemberAction,
  type TeamActionState,
} from "../application/actions";
import {
  formatCro,
  ORGANIZATION_ROLES,
  ROLE_DESCRIPTIONS_PT_BR,
  ROLE_LABELS_PT_BR,
} from "../domain/roles";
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

export interface TeamMemberItem {
  id: string;
  role: OrganizationRole;
  status: string;
  fullName: string;
  email: string;
  croNumber: string | null;
  croUf: string | null;
  specialty: string | null;
}

const initialState: TeamActionState = {};

export function TeamManagement({
  organizationId,
  orgSlug,
  organizationName,
  canInvite,
  members,
}: {
  organizationId: string;
  orgSlug: string;
  organizationName: string;
  canInvite: boolean;
  members: TeamMemberItem[];
}) {
  const [state, formAction, pending] = useActionState(
    inviteMemberAction,
    initialState,
  );

  return (
    <div className="space-y-6">
      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MailPlus className="size-5 text-primary" />
              Convidar membro para a equipe
            </CardTitle>
            <CardDescription>
              Os convites são enviados por e-mail via Resend (ou registrados em
              modo fallback no ambiente de desenvolvimento).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              <input
                type="hidden"
                name="organizationId"
                value={organizationId}
              />
              <input type="hidden" name="orgSlug" value={orgSlug} />
              <input
                type="hidden"
                name="organizationName"
                value={organizationName}
              />

              {state.error ? (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{state.error}</AlertDescription>
                </Alert>
              ) : null}

              {state.success ? (
                <Alert variant="success">
                  <CheckCircle2 className="size-4" />
                  <AlertDescription>
                    <p>{state.success}</p>
                    {state.devInviteUrl ? (
                      <p className="mt-1 break-all font-mono text-xs">
                        Link (dev): {state.devInviteUrl}
                      </p>
                    ) : null}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="invite-email">E-mail do profissional</Label>
                  <Input
                    id="invite-email"
                    name="email"
                    type="email"
                    placeholder="dentista@clinica.com.br"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-role">Perfil (RBAC)</Label>
                  <select
                    id="invite-role"
                    name="role"
                    defaultValue="dentist"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {ORGANIZATION_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS_PT_BR[role]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button type="submit" disabled={pending}>
                {pending ? "Enviando convite..." : "Enviar convite"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Membros ativos</CardTitle>
          <CardDescription>
            Controle de acesso por papel e registro profissional (CRO/UF)
            exigido para evoluções clínicas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profissional</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead>CRO/UF</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-muted-foreground"
                  >
                    Nenhum membro encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member) => {
                  const cro = formatCro(member.croNumber, member.croUf);
                  return (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.fullName}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {member.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          title={ROLE_DESCRIPTIONS_PT_BR[member.role]}
                        >
                          {ROLE_LABELS_PT_BR[member.role]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {cro ? (
                          <Badge variant="outline">{cro}</Badge>
                        ) : member.role === "dentist" ? (
                          <Badge variant="warning">CRO pendente</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
