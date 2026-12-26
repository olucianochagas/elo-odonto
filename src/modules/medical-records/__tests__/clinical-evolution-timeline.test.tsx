import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ClinicalEvolutionTimeline } from "../components/clinical-evolution-timeline";

describe("ClinicalEvolutionTimeline", () => {
  it("prevents editing finalized evolutions and offers addendum action", async () => {
    const user = userEvent.setup();

    render(
      <ClinicalEvolutionTimeline
        organizationId="org-1"
        orgSlug="clinica-demo"
        patientId="pat-1"
        canEdit={true}
        evolutions={[
          {
            id: "evo-1",
            dentistName: "Dra. Ana Souza",
            dentistCroSnapshot: "CRO-SP 12345",
            procedureSummary: "Restauração dente 16",
            clinicalNotes: "Procedimento concluído sem intercorrências.",
            toothReferences: [16],
            status: "finalized",
            finalizedAt: "2026-12-20T14:00:00Z",
            createdAt: "2026-12-20T13:30:00Z",
            addenda: [
              {
                id: "add-1",
                authorName: "Dra. Ana Souza",
                authorCroSnapshot: "CRO-SP 12345",
                reason: "Complemento de material",
                content: "Utilizada resina A2.",
                createdAt: "2026-12-20T15:00:00Z",
              },
            ],
          },
        ]}
      />,
    );

    expect(screen.getByText("Finalizada")).toBeInTheDocument();
    expect(screen.getAllByText("CRO-SP 12345").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Complemento de material")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Finalizar agora/i }),
    ).not.toBeInTheDocument();

    const addendumBtn = screen.getByRole("button", {
      name: /Registrar Adendo \/ Retificação/i,
    });
    expect(addendumBtn).toBeInTheDocument();

    await user.click(addendumBtn);
    expect(
      screen.getByText(/A evolução original permanecerá preservada/i),
    ).toBeInTheDocument();
  });
});
