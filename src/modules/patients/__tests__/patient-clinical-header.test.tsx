import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PatientClinicalHeader } from "../components/patient-clinical-header";

describe("PatientClinicalHeader", () => {
  it("renders critical clinical alerts prominently when present", () => {
    render(
      <PatientClinicalHeader
        patient={{
          fullName: "Maria Oliveira",
          cpf: "52998224725",
          birthDate: "1990-05-10",
          phone: "(11) 99999-9999",
          hasLgpdConsent: true,
          clinicalAlerts: ["Alergia: Penicilina", "Comorbidade: Hipertensão"],
        }}
      />,
    );

    expect(screen.getByText("Maria Oliveira")).toBeInTheDocument();
    expect(screen.getByText("LGPD consentido")).toBeInTheDocument();
    expect(screen.getByTestId("clinical-alerts-banner")).toBeInTheDocument();
    expect(screen.getByText("Alergia: Penicilina")).toBeInTheDocument();
    expect(screen.getByText("Comorbidade: Hipertensão")).toBeInTheDocument();
  });

  it("shows pending LGPD badge when patient has no consent", () => {
    render(
      <PatientClinicalHeader
        patient={{
          fullName: "João Santos",
          cpf: null,
          birthDate: null,
          phone: null,
          hasLgpdConsent: false,
          clinicalAlerts: [],
        }}
      />,
    );

    expect(
      screen.getByText("Consentimento LGPD pendente"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Nenhum alerta clínico crítico registrado/i),
    ).toBeInTheDocument();
  });
});
