import { describe, expect, it } from "vitest";
import {
  appointmentSchema,
  hasAppointmentConflict,
} from "../domain/schemas";

describe("Appointments domain", () => {
  const existing = [
    {
      id: "appt-1",
      dentistId: "dent-1",
      chairId: "chair-1",
      startsAt: "2026-12-27T13:00:00.000Z",
      endsAt: "2026-12-27T14:00:00.000Z",
      status: "confirmed" as const,
    },
    {
      id: "appt-2",
      dentistId: "dent-2",
      chairId: "chair-2",
      startsAt: "2026-12-27T15:00:00.000Z",
      endsAt: "2026-12-27T16:00:00.000Z",
      status: "cancelled" as const,
    },
  ];

  it("detects dentist overlap", () => {
    const result = hasAppointmentConflict(
      {
        dentistId: "dent-1",
        chairId: "chair-2",
        startsAt: "2026-12-27T13:30:00.000Z",
        endsAt: "2026-12-27T14:30:00.000Z",
      },
      existing,
    );
    expect(result.conflict).toBe(true);
    expect(result.reason).toMatch(/dentista/i);
  });

  it("detects chair overlap", () => {
    const result = hasAppointmentConflict(
      {
        dentistId: "dent-2",
        chairId: "chair-1",
        startsAt: "2026-12-27T13:15:00.000Z",
        endsAt: "2026-12-27T13:45:00.000Z",
      },
      existing,
    );
    expect(result.conflict).toBe(true);
    expect(result.reason).toMatch(/cadeira/i);
  });

  it("ignores cancelled slots and allows non-overlapping slots", () => {
    expect(
      hasAppointmentConflict(
        {
          dentistId: "dent-2",
          chairId: "chair-2",
          startsAt: "2026-12-27T15:00:00.000Z",
          endsAt: "2026-12-27T16:00:00.000Z",
        },
        existing,
      ).conflict,
    ).toBe(false);

    expect(
      hasAppointmentConflict(
        {
          dentistId: "dent-1",
          chairId: "chair-1",
          startsAt: "2026-12-27T14:00:00.000Z",
          endsAt: "2026-12-27T15:00:00.000Z",
        },
        existing,
      ).conflict,
    ).toBe(false);
  });

  it("rejects endsAt <= startsAt in schema", () => {
    const parsed = appointmentSchema.safeParse({
      patientId: "55555555-5555-4555-8555-555555555501",
      dentistId: "44444444-4444-4444-8444-444444444401",
      startsAt: "2026-12-27T14:00:00.000Z",
      endsAt: "2026-12-27T13:00:00.000Z",
      appointmentType: "evaluation",
    });
    expect(parsed.success).toBe(false);
  });
});
