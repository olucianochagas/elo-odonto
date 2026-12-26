import { z } from "zod";
import type {
  FinancialTransactionStatus,
  PaymentMethod,
  TreatmentPlanStatus,
} from "@/shared/types/database";

export const PAYMENT_METHOD_LABELS_PT_BR: Record<PaymentMethod, string> = {
  pix: "PIX",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  cash: "Dinheiro",
  bank_transfer: "Transferência",
  boleto: "Boleto",
  insurance: "Convênio",
};

export const TRANSACTION_STATUS_LABELS_PT_BR: Record<
  FinancialTransactionStatus,
  string
> = {
  pending: "Pendente",
  paid: "Pago",
  overdue: "Em atraso",
  cancelled: "Cancelado",
};

export const TREATMENT_PLAN_STATUS_LABELS_PT_BR: Record<
  TreatmentPlanStatus,
  string
> = {
  draft: "Rascunho",
  presented: "Apresentado",
  approved: "Aprovado",
  in_progress: "Em andamento",
  completed: "Concluído",
  cancelled: "Cancelado",
};

export const treatmentPlanSchema = z.object({
  patientId: z.string().uuid("Selecione um paciente."),
  title: z
    .string()
    .trim()
    .min(3, "Informe um título para o plano de tratamento.")
    .max(160),
  procedureName: z
    .string()
    .trim()
    .min(2, "Informe o procedimento principal."),
  toothFdi: z.number().int().min(11).max(85).optional().nullable(),
  unitPriceCents: z.number().int().min(0),
  discountCents: z.number().int().min(0).default(0),
  notes: z.string().trim().max(1000).optional(),
});

export const financialTransactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().trim().min(2, "Informe uma categoria.").max(80),
  description: z.string().trim().min(3, "Informe uma descrição.").max(200),
  amountCents: z.number().int().positive("O valor deve ser maior que zero."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
  patientId: z.string().uuid().optional().nullable(),
  paymentMethod: z
    .enum([
      "pix",
      "credit_card",
      "debit_card",
      "cash",
      "bank_transfer",
      "boleto",
      "insurance",
    ])
    .optional()
    .nullable(),
  status: z.enum(["pending", "paid"]).default("pending"),
});
