import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppointmentsBoard } from "../components/appointments-board";

describe("AppointmentsBoard", () => {
  it("filters appointments by status and opens new appointment dialog", async () => {
    const user = userEvent.setup();

    render(
      <AppointmentsBoard
        organizationId="org-1"
        orgSlug="clinica-sorriso"
        organizationName="Clínica Sorriso"
        canManage={true}
        patients={[{ id: "p1", label: "Maria Oliveira" }]}
        dentists={[{ id: "d1", label: "Dra. Ana Souza" }]}
        chairs={[{ id: "c1", label: "Consultório 1" }]}
        appointments={[
          {
            id: "a1",
            patientName: "Maria Oliveira",
            patientEmail: "maria@exemplo.com.br",
            dentistName: "Dra. Ana Souza",
            chairName: "Consultório 1",
            startsAt: "2026-12-27T13:00:00.000Z",
            endsAt: "2026-12-27T14:00:00.000Z",
            status: "confirmed",
            appointmentType: "restoration",
            notes: "Dente 16",
            reminderSentAt: null,
          },
          {
            id: "a2",
            patientName: "João Pedro",
            patientEmail: null,
            dentistName: "Dr. Carlos Lima",
            chairName: "Consultório 2",
            startsAt: "2026-12-27T15:00:00.000Z",
            endsAt: "2026-12-27T16:00:00.000Z",
            status: "scheduled",
            appointmentType: "evaluation",
            notes: null,
            reminderSentAt: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("Maria Oliveira")).toBeInTheDocument();
    expect(screen.getByText("João Pedro")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Filtrar por status/i),
      "confirmed",
    );
    expect(screen.getByText("Maria Oliveira")).toBeInTheDocument();
    expect(screen.queryByText("João Pedro")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Nova consulta/i }));
    expect(
      screen.getByRole("heading", { name: /Agendar nova consulta/i }),
    ).toBeInTheDocument();
  });
});
