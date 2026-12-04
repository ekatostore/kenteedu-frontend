import type { InvoiceDetail, PaymentInput } from "./api";
import { needsReference } from "./statuses";

export interface PaymentValues {
  amount: string;
  received_on: string;
  method: string;
  network: string;
  reference: string;
  note: string;
  proof: File | null;
  restore_access: boolean;
  email_receipt: boolean;
}

export type PaymentErrors = Partial<Record<keyof PaymentValues, string>>;

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const PROOF_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);

export function paymentDefaults(invoice: InvoiceDetail): PaymentValues {
  const defaults = invoice.record_defaults;
  return {
    amount: Number(defaults.amount).toFixed(2),
    received_on: defaults.received_on,
    method: defaults.method,
    network: "",
    reference: "",
    note: "",
    proof: null,
    restore_access: defaults.restore_access,
    email_receipt: defaults.email_receipt,
  };
}

/**
 * Checks 02/14's form as the API will: staff can't record more than the balance.
 * `today` is Ghana's date ("2026-11-29").
 */
export function validatePayment(
  values: PaymentValues,
  today: string,
  balance: string,
): PaymentErrors {
  const errors: PaymentErrors = {};
  const amount = Number(values.amount.replace(/[,\s]/g, ""));
  if (!values.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = "Enter an amount above zero.";
  } else if (amount > Number(balance) + 0.0001) {
    errors.amount = `The balance is GH₵ ${Number(balance).toLocaleString("en-GH", { minimumFractionDigits: 2 })}.`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.received_on)) {
    errors.received_on = "Choose the date it was received.";
  } else if (values.received_on > today) {
    errors.received_on = "The date can’t be in the future.";
  }
  if (!values.method) errors.method = "Choose how it was paid.";
  if (values.method === "momo" && !values.network) errors.network = "Choose the network.";
  if (needsReference(values.method) && !values.reference.trim()) {
    errors.reference = "Enter the payment reference.";
  }
  if (values.proof) {
    if (values.proof.size > MAX_PROOF_BYTES) errors.proof = "Proof of payment can be up to 5 MB.";
    else if (!PROOF_TYPES.has(values.proof.type)) errors.proof = "Attach a PDF, PNG or JPEG.";
  }
  return errors;
}

export function paymentInput(values: PaymentValues): PaymentInput {
  return {
    amount: Number(values.amount.replace(/[,\s]/g, "")).toFixed(2),
    received_on: values.received_on,
    method: values.method,
    network: values.method === "momo" ? values.network : "",
    reference: values.reference.trim(),
    note: values.note.trim(),
    proof: values.proof,
    restore_access: values.restore_access,
    email_receipt: values.email_receipt,
  };
}
