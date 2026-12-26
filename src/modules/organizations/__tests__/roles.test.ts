import { describe, expect, it } from "vitest";
import {
  canEditAnamnesis,
  canEditMedicalRecords,
  canManagePatients,
  canManageTeam,
  canViewAuditLogs,
  formatCro,
} from "../domain/roles";

describe("RBAC role helpers", () => {
  it("grants management and audit access only to owner and admin", () => {
    expect(canManageTeam("owner")).toBe(true);
    expect(canManageTeam("admin")).toBe(true);
    expect(canManageTeam("dentist")).toBe(false);
    expect(canManageTeam("receptionist")).toBe(false);
    expect(canManageTeam("assistant")).toBe(false);

    expect(canViewAuditLogs("owner")).toBe(true);
    expect(canViewAuditLogs("admin")).toBe(true);
    expect(canViewAuditLogs("dentist")).toBe(false);
  });

  it("restricts medical record edits to owner, admin, and dentist", () => {
    expect(canEditMedicalRecords("owner")).toBe(true);
    expect(canEditMedicalRecords("admin")).toBe(true);
    expect(canEditMedicalRecords("dentist")).toBe(true);
    expect(canEditMedicalRecords("receptionist")).toBe(false);
    expect(canEditMedicalRecords("assistant")).toBe(false);
  });

  it("allows assistant to record anamnesis and receptionist to manage patients", () => {
    expect(canEditAnamnesis("assistant")).toBe(true);
    expect(canEditAnamnesis("receptionist")).toBe(false);
    expect(canManagePatients("receptionist")).toBe(true);
    expect(canManagePatients("assistant")).toBe(false);
  });

  it("formats CRO/UF cleanly", () => {
    expect(formatCro("12345", "sp")).toBe("CRO-SP 12345");
    expect(formatCro("", "SP")).toBeNull();
    expect(formatCro("12345", null)).toBeNull();
  });
});
