import type { OrganizationRole } from "@/shared/types/database";

export const ORGANIZATION_ROLES: readonly OrganizationRole[] = [
  "owner",
  "admin",
  "dentist",
  "receptionist",
  "assistant",
] as const;

export const ROLE_LABELS_PT_BR: Record<OrganizationRole, string> = {
  owner: "Proprietário(a)",
  admin: "Administrador(a)",
  dentist: "Cirurgião-Dentista",
  receptionist: "Recepção",
  assistant: "ASB / TSB (Auxiliar)",
};

export const ROLE_DESCRIPTIONS_PT_BR: Record<OrganizationRole, string> = {
  owner: "Acesso total à clínica, faturamento, equipe, auditoria e prontuários.",
  admin: "Gestão operacional, equipe, unidades, auditoria e prontuários.",
  dentist: "Atendimento clínico, anamnese, odontograma e evolução imutável.",
  receptionist: "Cadastro de pacientes, consentimentos LGPD e leitura de apoio.",
  assistant: "Apoio clínico, coleta de anamnese e visualização de prontuário.",
};

export function canManageTeam(role: OrganizationRole): boolean {
  return role === "owner" || role === "admin";
}

export function canViewAuditLogs(role: OrganizationRole): boolean {
  return role === "owner" || role === "admin";
}

export function canManagePatients(role: OrganizationRole): boolean {
  return (
    role === "owner" ||
    role === "admin" ||
    role === "dentist" ||
    role === "receptionist"
  );
}

export function canEditAnamnesis(role: OrganizationRole): boolean {
  return (
    role === "owner" ||
    role === "admin" ||
    role === "dentist" ||
    role === "assistant"
  );
}

export function canEditMedicalRecords(role: OrganizationRole): boolean {
  return role === "owner" || role === "admin" || role === "dentist";
}

export function formatCro(
  croNumber: string | null | undefined,
  croUf: string | null | undefined,
): string | null {
  const num = croNumber?.trim();
  const uf = croUf?.trim().toUpperCase();
  if (!num || !uf) return null;
  return `CRO-${uf} ${num}`;
}
