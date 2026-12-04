import type { Discount, InvoiceRow, Payment, PaymentBody, Structure } from "./api";

/** Fees & payments (08/01, 08/02, 08/11, 08/12). Money arrives and leaves as "1450.00". */

export const INVOICE_STATUS: Record<string, "neutral" | "success" | "warning" | "danger" | "info"> =
  {
    unpaid: "danger",
    part_paid: "warning",
    paid: "success",
    overdue: "danger",
    cancelled: "neutral",
    carried: "info",
  };

export const INVOICE_FILTERS = [
  { value: "", label: "All" },
  { value: "owing", label: "Owing" },
  { value: "unpaid", label: "Unpaid" },
  { value: "part_paid", label: "Part paid" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "carried", label: "Carried forward" },
  { value: "cancelled", label: "Cancelled" },
];

export const METHODS = [
  { value: "momo", label: "Mobile Money" },
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "cheque", label: "Cheque" },
] as const;

export const NETWORKS = [
  { value: "mtn", label: "MTN" },
  { value: "telecel", label: "Telecel" },
  { value: "airteltigo", label: "AirtelTigo" },
] as const;

export const WHO_PAYS = [
  { value: "all", label: "All students" },
  { value: "family", label: "One per family" },
  { value: "opted_in", label: "Opted-in students" },
  { value: "transport", label: "Transport riders" },
  { value: "boarders", label: "Boarders" },
] as const;

/** The API needs a reference for everything but cash. */
export const needsReference = (method: string) => method !== "cash";

/** Pesewas, so sums don't drift: "1,250.50" → 125050; null if it isn't money. */
export function toPesewas(value: string): number | null {
  const clean = value.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole = "0", part = ""] = clean.split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}

export const fromPesewas = (pesewas: number) => (pesewas / 100).toFixed(2);

// --- fee structures -------------------------------------------------------------------------------

export interface ItemValues {
  key: string;
  name: string;
  amount: string;
  required: boolean;
  who_pays: string;
}

export interface StructureValues {
  name: string;
  term: string;
  levels: string[];
  due_on: string;
  allow_part_payments: boolean;
  instalments: boolean;
  max_instalments: string;
  late: boolean;
  late_fee: string;
  sibling_discount: boolean;
  items: ItemValues[];
}

export type StructureErrors = Partial<
  Record<"name" | "levels" | "due_on" | "max_instalments" | "late_fee" | "items", string>
> & {
  rows?: Record<string, Partial<Record<"name" | "amount", string>>>;
};

let nextKey = 0;
export const newItemKey = () => `item-${(nextKey += 1)}`;

export const blankItem = (): ItemValues => ({
  key: newItemKey(),
  name: "",
  amount: "",
  required: true,
  who_pays: "all",
});

export function structureValuesFrom(structure: Structure | null, term: string): StructureValues {
  return {
    name: structure?.name ?? "",
    term: structure?.term.id ?? term,
    levels: structure?.levels.map((level) => level.id) ?? [],
    due_on: structure?.due_on ?? "",
    allow_part_payments: structure?.allow_part_payments ?? true,
    instalments: structure ? structure.max_instalments !== null : false,
    max_instalments: structure?.max_instalments ? String(structure.max_instalments) : "3",
    late: structure ? structure.late_fee !== null : false,
    late_fee: structure?.late_fee ?? "",
    sibling_discount: structure?.sibling_discount ?? true,
    items: structure?.items.map((item) => ({
      key: newItemKey(),
      name: item.name,
      amount: item.amount,
      required: item.required,
      who_pays: item.who_pays,
    })) ?? [blankItem()],
  };
}

/** Items everyone pays (all students, or once per family), as "Required total per student". */
export function requiredTotal(items: ItemValues[]): number {
  return items
    .filter((item) => item.required && (item.who_pays === "all" || item.who_pays === "family"))
    .reduce((sum, item) => sum + (toPesewas(item.amount) ?? 0), 0);
}

/** Opted-in, transport and boarding items are never required (the API's rule). */
export const optionalOnly = (whoPays: string) =>
  whoPays === "opted_in" || whoPays === "transport" || whoPays === "boarders";

export function validateStructure(values: StructureValues): StructureErrors {
  const errors: StructureErrors = {};
  if (!values.name.trim()) errors.name = "Give the fee structure a name.";
  if (values.levels.length === 0) errors.levels = "Choose at least one grade level.";
  if (values.instalments) {
    const count = Number(values.max_instalments);
    if (!Number.isInteger(count) || count < 1 || count > 12)
      errors.max_instalments = "Enter 1 to 12 instalments.";
  }
  if (values.late && toPesewas(values.late_fee) === null)
    errors.late_fee = "Enter the late fee in cedis.";
  if (values.items.length === 0) errors.items = "Add at least one fee item.";
  const rows: NonNullable<StructureErrors["rows"]> = {};
  const seen = new Set<string>();
  for (const item of values.items) {
    const row: Partial<Record<"name" | "amount", string>> = {};
    const name = item.name.trim().toLowerCase();
    if (!name) row.name = "Name the item.";
    else if (seen.has(name)) row.name = "Each item needs its own name.";
    seen.add(name);
    if (toPesewas(item.amount) === null) row.amount = "Enter an amount.";
    if (Object.keys(row).length > 0) rows[item.key] = row;
  }
  if (Object.keys(rows).length > 0) errors.rows = rows;
  return errors;
}

export function structureBody(values: StructureValues, status: "draft" | "active") {
  return {
    name: values.name.trim(),
    term: values.term,
    levels: values.levels,
    due_on: values.due_on || null,
    status,
    allow_part_payments: values.allow_part_payments,
    max_instalments: values.instalments ? Number(values.max_instalments) : null,
    late_fee: values.late ? fromPesewas(toPesewas(values.late_fee) ?? 0) : null,
    sibling_discount: values.sibling_discount,
    items: values.items.map((item) => ({
      name: item.name.trim(),
      amount: fromPesewas(toPesewas(item.amount) ?? 0),
      required: optionalOnly(item.who_pays) ? false : item.required,
      who_pays: item.who_pays,
    })),
  };
}

/** Once invoices are made, the API keeps the items, levels and term as they are. */
export function lockedChanges(structure: Structure | null) {
  return structure !== null && structure.invoices > 0;
}

// --- payments ---------------------------------------------------------------------------------------

export interface PaymentValues {
  amount: string;
  method: string;
  network: string;
  reference: string;
  payer_phone: string;
  paid_on: string;
  note: string;
  send_receipt: boolean;
}

export type PaymentErrors = Partial<Record<keyof PaymentValues | "invoice", string>>;

export const paymentValuesFrom = (
  invoice: Pick<InvoiceRow, "balance"> | null,
  today: string,
): PaymentValues => ({
  amount: invoice ? invoice.balance : "",
  method: "momo",
  network: "mtn",
  reference: "",
  payer_phone: "",
  paid_on: today,
  note: "",
  send_receipt: true,
});

export function validatePayment(
  values: PaymentValues,
  invoice: Pick<InvoiceRow, "balance"> | null,
  today: string,
  allowPart = true,
): PaymentErrors {
  const errors: PaymentErrors = {};
  if (!invoice) errors.invoice = "Choose the invoice being paid.";
  const amount = toPesewas(values.amount);
  const balance = invoice ? (toPesewas(invoice.balance) ?? 0) : 0;
  if (amount === null || amount <= 0) errors.amount = "Enter an amount above zero.";
  else if (invoice && amount > balance)
    errors.amount = `That’s more than the balance (GH₵ ${fromPesewas(balance)}).`;
  else if (invoice && !allowPart && amount !== balance)
    errors.amount = `This fee structure needs the full balance (GH₵ ${fromPesewas(balance)}) in one payment.`;
  if (!values.paid_on) errors.paid_on = "Enter the payment date.";
  else if (values.paid_on > today) errors.paid_on = "The payment date can’t be in the future.";
  if (values.method === "momo" && !values.network)
    errors.network = "Choose the Mobile Money network.";
  if (needsReference(values.method) && !values.reference.trim())
    errors.reference = "Enter the transaction ID or reference.";
  return errors;
}

export function paymentBody(values: PaymentValues, invoice: string): PaymentBody {
  return {
    invoice,
    amount: fromPesewas(toPesewas(values.amount) ?? 0),
    method: values.method,
    network: values.method === "momo" ? values.network : "",
    reference: values.reference.trim(),
    payer_phone: values.payer_phone.trim(),
    paid_on: values.paid_on,
    note: values.note.trim(),
    send_receipt: values.send_receipt,
  };
}

/** "MTN Mobile Money", "Cash". */
export const methodLine = (payment: Pick<Payment, "method_label" | "network_label">) =>
  [payment.network_label, payment.method_label].filter(Boolean).join(" ");

/** The balance left once this payment is in. */
export const balanceAfter = (balance: string, amount: string) =>
  fromPesewas(Math.max(0, (toPesewas(balance) ?? 0) - (toPesewas(amount) ?? 0)));

// --- discounts & scholarships (08/13) -------------------------------------------------------------

export const DISCOUNT_RULES = [
  { value: "manual", label: "Scholarship / bursary" },
  { value: "sibling", label: "Sibling discount" },
  { value: "staff_child", label: "Staff child" },
  { value: "early_payment", label: "Early payment" },
] as const;

export interface DiscountValues {
  name: string;
  rule: string;
  kind: "percent" | "amount";
  value: string;
  applies_to: "all" | "tuition";
  from_term: string;
  until_term: string;
  early_until: string;
  active: boolean;
  students: { id: string; name: string; detail: string }[];
}

export type DiscountErrors = Partial<
  Record<"name" | "value" | "early_until" | "until_term" | "students", string>
>;

export function discountValuesFrom(
  discount:
    | (Discount & { students?: { id: string; full_name: string; admission_number: string }[] })
    | null,
): DiscountValues {
  return {
    name: discount?.name ?? "",
    rule: discount?.rule ?? "manual",
    kind: discount?.kind === "amount" ? "amount" : "percent",
    value: discount ? discount.value.replace(/\.00$/, "") : "",
    applies_to: discount?.applies_to === "tuition" ? "tuition" : "all",
    from_term: discount?.from_term?.id ?? "",
    until_term: discount?.until_term?.id ?? "",
    early_until: discount?.early_until ?? "",
    active: discount?.active ?? true,
    students: (discount?.students ?? []).map((student) => ({
      id: student.id,
      name: student.full_name,
      detail: student.admission_number,
    })),
  };
}

export function validateDiscount(values: DiscountValues, termOrder: string[]): DiscountErrors {
  const errors: DiscountErrors = {};
  if (!values.name.trim()) errors.name = "Give it a name.";
  const value = toPesewas(values.value);
  if (value === null || value <= 0 || (values.kind === "percent" && value > 10_000)) {
    errors.value =
      values.kind === "percent"
        ? "Enter a percentage from 0 to 100."
        : "Enter an amount above zero.";
  }
  if (values.rule === "early_payment" && !values.early_until)
    errors.early_until = "Choose the day the early-payment discount ends.";
  if (
    values.from_term &&
    values.until_term &&
    termOrder.indexOf(values.until_term) < termOrder.indexOf(values.from_term)
  ) {
    errors.until_term = "“Until” can’t be before “From”.";
  }
  return errors;
}

export function discountBody(values: DiscountValues) {
  return {
    name: values.name.trim(),
    rule: values.rule,
    kind: values.kind,
    value: fromPesewas(toPesewas(values.value) ?? 0),
    applies_to: values.applies_to,
    from_term: values.from_term || null,
    until_term: values.until_term || null,
    early_until: values.rule === "early_payment" ? values.early_until || null : null,
    active: values.active,
    ...(values.rule === "manual" ? { students: values.students.map((student) => student.id) } : {}),
  };
}

/** Automatic discounts apply by rule; scholarships go to chosen students. */
export const discountType = (rule: string) => (rule === "manual" ? "Chosen students" : "Automatic");

// --- payment plans --------------------------------------------------------------------------------

export interface Instalment {
  key: string;
  due_on: string;
  amount: string;
}

function addMonths(day: string, months: number): string {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
  const at = new Date(Date.UTC(year, month - 1 + months, 1));
  const last = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 0)).getUTCDate();
  at.setUTCDate(Math.min(date, last));
  return at.toISOString().slice(0, 10);
}

/** The balance split evenly over monthly instalments (the last one takes the pesewas left). */
export function splitPlan(balance: string, count: number, firstDue: string): Instalment[] {
  const total = toPesewas(balance) ?? 0;
  const parts = Math.max(1, count);
  const each = Math.floor(total / parts);
  return Array.from({ length: parts }, (_, index) => ({
    key: newItemKey(),
    due_on: addMonths(firstDue, index),
    amount: fromPesewas(index === parts - 1 ? total - each * (parts - 1) : each),
  }));
}

/** The API's checks on a plan. */
export function planProblems(
  instalments: Instalment[],
  balance: string,
  maxCount: number | null,
  today: string,
): string[] {
  const problems: string[] = [];
  if (instalments.length === 0) problems.push("Add at least one instalment.");
  if (maxCount && instalments.length > maxCount)
    problems.push(`This fee structure allows up to ${maxCount} instalments.`);
  const amounts = instalments.map((item) => toPesewas(item.amount));
  if (amounts.some((amount) => amount === null || amount <= 0))
    problems.push("Each instalment needs an amount above zero.");
  if (instalments.some((item) => !item.due_on)) problems.push("Give each instalment a date.");
  else if (instalments.some((item) => item.due_on < today))
    problems.push("Instalments can’t be due in the past.");
  const dates = instalments.map((item) => item.due_on);
  if (dates.join() !== [...dates].sort().join() || new Set(dates).size !== dates.length) {
    problems.push("Put the instalments in date order, one per date.");
  }
  const sum = amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0);
  if (instalments.length > 0 && sum !== (toPesewas(balance) ?? 0)) {
    problems.push(
      `The instalments must add up to the balance (GH₵ ${fromPesewas(toPesewas(balance) ?? 0)}).`,
    );
  }
  return problems;
}
