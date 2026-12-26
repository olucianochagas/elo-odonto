import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OdontogramChart } from "../components/odontogram-chart";

describe("OdontogramChart", () => {
  it("switches between permanent and deciduous dentition and saves a surface entry", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(
      <OdontogramChart
        organizationId="org-1"
        orgSlug="clinica-demo"
        patientId="pat-1"
        canEdit={true}
        initialEntries={[]}
        onSaveOverride={onSave}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Dente 16, face Oclusal (O)" }),
    ).toBeInTheDocument();

    // Switch to deciduous
    await user.click(screen.getByRole("button", { name: "Decídua (51–85)" }));
    expect(
      screen.getByRole("button", { name: "Dente 55, dente inteiro" }),
    ).toBeInTheDocument();

    // Back to permanent and record a caries finding on tooth 16 occlusal surface
    await user.click(screen.getByRole("button", { name: "Permanente (11–48)" }));
    await user.click(
      screen.getByRole("button", { name: "Dente 16, face Oclusal (O)" }),
    );

    expect(
      screen.getByText(/Registrar achado — Dente 16/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Salvar registro" }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        toothFdi: 16,
        surface: "O",
        condition: "caries",
        dentition: "permanent",
      }),
    );
  });
});
