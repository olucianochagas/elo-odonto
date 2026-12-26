import { describe, expect, it } from "vitest";
import {
  calculatePlanTotalCents,
  formatCentsBrl,
  parseBrlToCents,
  summarizeFinancialCashflow,
} from "../domain/money";

describe("Financial money helpers", () => {
  it("formats cents as BRL currency", () => {
    expect(formatCentsBrl(72000)).toMatch(/720,00/);
  });

  it("parses Brazilian and dot-decimal inputs into cents", () => {
    expect(parseBrlToCents("1.250,50")).toBe(125050);
    expect(parseBrlToCents("480,00")).toBe(48000);
    expect(parseBrlToCents("350.25")).toBe(35025);
    expect(parseBrlToCents("")).toBe(0);
  });

  it("calculates treatment plan total applying discount safely", () => {
    expect(
      calculatePlanTotalCents(
        [
          { quantity: 1, unitPriceCents: 28000 },
          { quantity: 2, unitPriceCents: 24000 },
        ],
        4000,
      ),
    ).toBe(72000);
    expect(
      calculatePlanTotalCents([{ quantity: 1, unitPriceCents: 1000 }], 5000),
    ).toBe(0);
  });

  it("summarizes cashflow ignoring cancelled entries", () => {
    const summary = summarizeFinancialCashflow([
      { type: "income", status: "paid", amountCents: 28000 },
      { type: "income", status: "pending", amountCents: 44000 },
      { type: "expense", status: "paid", amountCents: 12000 },
      { type: "expense", status: "pending", amountCents: 30000 },
      { type: "income", status: "cancelled", amountCents: 99999 },
    ]);

    expect(summary).toEqual({
      receivedCents: 28000,
      receivableCents: 44000,
      expensesPaidCents: 12000,
      expensesPendingCents: 30000,
      balanceCents: 16000,
    });
  });
});
