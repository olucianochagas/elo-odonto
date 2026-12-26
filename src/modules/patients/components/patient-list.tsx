"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Search, UserPlus } from "lucide-react";
import { calculateAgeYears, formatCpf } from "../domain/cpf";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

export interface PatientListItem {
  id: string;
  fullName: string;
  cpf: string | null;
  birthDate: string | null;
  phone: string | null;
  email: string | null;
  hasLgpdConsent: boolean;
}

export function PatientList({
  orgSlug,
  canCreate,
  patients,
}: {
  orgSlug: string;
  canCreate: boolean;
  patients: PatientListItem[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return patients;
    const digits = normalized.replaceAll(/\D/g, "");
    return patients.filter((p) => {
      if (p.fullName.toLowerCase().includes(normalized)) return true;
      if (digits && p.cpf?.includes(digits)) return true;
      if (digits && p.phone?.replaceAll(/\D/g, "").includes(digits)) return true;
      return false;
    });
  }, [patients, query]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-lg">Pacientes</CardTitle>
          <CardDescription>
            {patients.length} paciente(s) ativo(s) nesta clínica.
          </CardDescription>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Buscar paciente"
              placeholder="Buscar por nome, CPF ou telefone..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-8 sm:w-72"
            />
          </div>
          {canCreate ? (
            <Button asChild>
              <Link href={`/app/${orgSlug}/patients/new`}>
                <UserPlus className="size-4" />
                Novo paciente
              </Link>
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Paciente</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>LGPD</TableHead>
              <TableHead className="text-right">Prontuário</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-muted-foreground"
                >
                  Nenhum paciente encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((patient) => {
                const age = calculateAgeYears(patient.birthDate);
                return (
                  <TableRow key={patient.id}>
                    <TableCell>
                      <div className="font-medium">{patient.fullName}</div>
                      {age !== null ? (
                        <div className="text-xs text-muted-foreground">
                          {age} anos
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {patient.cpf ? formatCpf(patient.cpf) : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {patient.phone ?? "—"}
                    </TableCell>
                    <TableCell>
                      {patient.hasLgpdConsent ? (
                        <Badge variant="success">Consentido</Badge>
                      ) : (
                        <Badge variant="warning">Pendente</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/app/${orgSlug}/patients/${patient.id}`}>
                          <FileText className="size-3.5" />
                          Abrir prontuário
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
