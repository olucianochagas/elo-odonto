export function formatCentsBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function parseBrlToCents(raw: string): number {
  const cleaned = raw.replaceAll(/[^\d.,-]/g, "").trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    normalized = cleaned.replaceAll(".", "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    normalized = cleaned.replace(",", ".");
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function calculatePlanTotalCents(
  items: Array<{ quantity: number; unitPriceCents: number }>,
  discountCents = 0,
): number {
  const gross = items.reduce(
    (acc, item) => acc + Math.max(0, item.quantity) * Math.max(0, item.unitPriceCents),
    0,
  );
  return Math.max(0, gross - Math.max(0, discountCents));
}

export interface CashflowSummary {
  receivedCents: number;
  receivableCents: number;
  expensesPaidCents: number;
  expensesPendingCents: number;
  balanceCents: number;
}

export function summarizeFinancialCashflow(
  transactions: Array<{
    type: "income" | "expense";
    status: "pending" | "paid" | "overdue" | "cancelled";
    amountCents: number;
  }>,
): CashflowSummary {
  let receivedCents = 0;
  let receivableCents = 0;
  let expensesPaidCents = 0;
  let expensesPendingCents = 0;

  for (const tx of transactions) {
    if (tx.status === "cancelled") continue;
    if (tx.type === "income") {
      if (tx.status === "paid") receivedCents += tx.amountCents;
      else receivableCents += tx.amountCents;
    } else if (tx.status === "paid") {
      expensesPaidCents += tx.amountCents;
    } else {
      expensesPendingCents += tx.amountCents;
    }
  }

  return {
    receivedCents,
    receivableCents,
    expensesPaidCents,
    expensesPendingCents,
    balanceCents: receivedCents - expensesPaidCents,
  };
}
