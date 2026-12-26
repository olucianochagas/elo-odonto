import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FinancialWorkspace } from "../components/financial-workspace";

describe("FinancialWorkspace", () => {
  it("renders cashflow KPIs and switches to treatment plans tab", async () => {
    const user = userEvent.setup();

    render(
      <FinancialWorkspace
        organizationId="org-1"
        orgSlug="clinica-sorriso"
        canManageFinance={true}
        canManagePlans={true}
        patients={[{ id: "p1", label: "Maria Oliveira" }]}
        transactions={[
          {
            id: "tx-1",
            type: "income",
            category: "Consultas",
            description: "Sinal profilaxia",
            amountCents: 28000,
            dueDate: "2026-12-25",
            paymentMethod: "pix",
            status: "paid",
            patientName: "Maria Oliveira",
          },
        ]}
        plans={[
          {
            id: "pl-1",
            title: "Plano Restaurador Maria",
            patientName: "Maria Oliveira",
            status: "approved",
            totalCents: 72000,
            discountCents: 4000,
            createdAt: "2026-12-24T12:00:00Z",
          },
        ]}
      />,
    );

    expect(screen.getByText("Receita recebida")).toBeInTheDocument();
    expect(screen.getByText("Sinal profilaxia")).toBeInTheDocument();

    await user.click(
      screen.getByRole("tab", { name: /Planos de Tratamento/i }),
    );
    expect(screen.getByText("Plano Restaurador Maria")).toBeInTheDocument();
    expect(screen.getByText("Aprovado")).toBeInTheDocument();
  });
});
