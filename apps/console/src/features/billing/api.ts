"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";
import { postForm } from "@/lib/upload";

const BASE = `${CONSOLE}/billing`;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
/** Money arrives as strings ("9600.00"); older builds may send numbers. */
const money = z.union([z.string(), z.number()]).transform(String);

// --- pricing (02/07) -------------------------------------------------------------------------------

export const planSchema = z.object({
  code: z.string(),
  label: z.string(),
  per: z.string(),
  cycle_label: text,
  blurb: text,
  price_per_student: money,
  minimum_charge: money,
  grace_days: z.number(),
  free_sms_credits: z.number(),
  includes_optional_modules: z.boolean(),
  available_for_new: z.boolean(),
  is_active: z.boolean(),
  schools: z.number(),
});

export type Plan = z.infer<typeof planSchema>;

export const addonSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: money,
  price_is_minimum: z.boolean(),
  price_display: text,
  charge: z.string(),
  charge_label: text,
  applies_to: z.string(),
  applies_to_label: text,
  sms_credits: z.number(),
  is_active: z.boolean(),
});

export type AddOn = z.infer<typeof addonSchema>;

const choiceSchema = z.object({ code: z.string(), label: z.string() });

const policySchema = z.object({
  after_grace: z.string(),
  after_grace_choices: z.array(choiceSchema),
  send_reminders: z.boolean(),
  reminder_days: z.array(z.number()),
  company_address: text,
  bank_details: text,
  tax_lines: z.array(z.object({ name: z.string(), percent: money })),
});

export type Policy = z.infer<typeof policySchema>;

export const pricingSchema = z.object({
  plans: z.array(planSchema),
  policy: policySchema,
  addons: z.array(addonSchema),
  grace_choices: z.array(z.number()),
  cycles: z.array(choiceSchema),
});

export type Pricing = z.infer<typeof pricingSchema>;

// --- invoices, payments, subscriptions (02/08, 02/14) --------------------------------------------

const schoolRef = z.object({ id: z.string(), name: z.string(), slug: z.string().default("") });
const planRef = z.object({ code: z.string(), label: z.string(), per: z.string() });

export const invoiceRowSchema = z.object({
  number: z.string(),
  school: schoolRef,
  kind: z.string(),
  plan: planRef.nullable(),
  period: text,
  period_starts_on: z.string().nullable(),
  period_ends_on: z.string().nullable(),
  students: z.number().nullable(),
  total: money,
  paid: money,
  balance: money,
  issued_on: z.string(),
  due_on: z.string(),
  status: z.string(),
  status_label: z.string(),
  status_detail: text,
});

export type InvoiceRow = z.infer<typeof invoiceRowSchema>;

const statsSchema = z.object({
  billed: z.object({ amount: money, invoices: z.number() }),
  collected: z.object({ amount: money, percent: z.number() }),
  outstanding: z.object({ amount: money, schools: z.number() }),
  yearly_revenue: z.object({ amount: money, schools: z.number() }),
});

export type BillingStats = z.infer<typeof statsSchema>;

const invoiceListSchema = paginated(invoiceRowSchema).extend({
  stats: statsSchema,
  plans: z.array(choiceSchema),
  statuses: z.array(choiceSchema),
});

export const paymentSchema = z.object({
  id: z.string(),
  receipt_number: text,
  invoice: z.string(),
  school: z.object({ id: z.string(), name: z.string() }),
  amount: money,
  received_on: z.string(),
  method: z.string(),
  method_label: z.string(),
  network: text,
  reference: text,
  note: text,
  source: z.string(),
  source_label: z.string(),
  provider_fee: money.nullable(),
  has_proof: z.boolean(),
  state: z.enum(["recorded", "reversed"]).catch("recorded"),
  recorded_by: text,
  recorded_at: z.string(),
  reverse_reason: text,
});

export type Payment = z.infer<typeof paymentSchema>;

export const invoiceDetailSchema = invoiceRowSchema.extend({
  billed_to: z.record(z.string(), z.unknown()).catch({}),
  tenant: text,
  lines: z.array(
    z.object({
      kind: text,
      description: z.string(),
      quantity: z.number(),
      unit_price: money,
      amount: money,
    }),
  ),
  subtotal: money,
  tax: money,
  credit: money,
  grace_ends_on: z.string().nullable(),
  days_overdue: z.number(),
  void_reason: text,
  replaced_by: z.string().nullable(),
  school_held: text,
  history: z.array(z.object({ kind: text, text: z.string(), occurred_at: z.string(), by: text })),
  payments: z.array(paymentSchema),
  record_defaults: z.object({
    amount: money,
    received_on: z.string(),
    method: z.string(),
    restore_access: z.boolean(),
    email_receipt: z.boolean(),
    email: text,
  }),
  contact: z.object({ email: text, phone: text, phone_display: text }).partial().catch({}),
});

export type InvoiceDetail = z.infer<typeof invoiceDetailSchema>;

export const subscriptionRowSchema = z.object({
  school: schoolRef.extend({ status: z.string() }),
  plan: planRef,
  next_plan: z.object({ code: z.string(), label: z.string() }).nullable(),
  status: z.string(),
  status_label: z.string(),
  held: text,
  discount: text,
  period_starts_on: z.string().nullable(),
  renews_on: z.string().nullable(),
  trial_ends_on: z.string().nullable(),
  students_billed: z.number(),
  estimated_students: z.number().nullable(),
  balance: money,
});

export type SubscriptionRow = z.infer<typeof subscriptionRowSchema>;

const subscriptionDetailSchema = subscriptionRowSchema.extend({
  next_period: z.object({
    starts_on: z.string().nullable(),
    ends_on: z.string().nullable(),
    label: text,
    terms: z.number().nullable().catch(null),
    estimated: z.boolean(),
  }),
  addons: z.array(
    z.object({
      id: z.number(),
      addon: addonSchema,
      quantity: z.number(),
      billed_on: z.string().nullable(),
    }),
  ),
  invoices: z.array(invoiceRowSchema),
});

export type SubscriptionDetail = z.infer<typeof subscriptionDetailSchema>;

const renewalsSchema = z.object({
  from: z.string(),
  to: z.string(),
  renewals: z.array(
    z.object({
      school: schoolRef,
      plan: planRef,
      renews_on: z.string(),
      amount: money.nullable(),
      invoice: z.string().nullable(),
      status: z.string(),
      status_label: z.string(),
    }),
  ),
});

export type Renewal = z.infer<typeof renewalsSchema>["renewals"][number];

// --- keys -------------------------------------------------------------------------------------------

export interface ListFilters {
  q: string;
  plan: string;
  status: string;
  page: number;
  /** Invoices only: one school's invoices (the link from a school's page). */
  school?: string;
  /** Payments only. */
  method?: string;
}

export const PAGE_SIZE = 20;

export const billingKeys = {
  all: ["console", "billing"] as const,
  pricing: ["console", "billing", "pricing"] as const,
  invoices: (filters: ListFilters) => ["console", "billing", "invoices", filters] as const,
  invoice: (number: string) => ["console", "billing", "invoice", number] as const,
  payments: (filters: ListFilters) => ["console", "billing", "payments", filters] as const,
  subscriptions: (filters: ListFilters) =>
    ["console", "billing", "subscriptions", filters] as const,
  subscription: (schoolId: string) => ["console", "billing", "subscription", schoolId] as const,
  renewals: (from: string, to: string) => ["console", "billing", "renewals", from, to] as const,
};

/** Billing changes show up on the overview, the schools and the school pages too. */
function useRefreshBilling() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: billingKeys.all });
    void client.invalidateQueries({ queryKey: ["console", "schools"] });
    void client.invalidateQueries({ queryKey: ["console", "overview"] });
  };
}

// --- queries ----------------------------------------------------------------------------------------

export function usePricing() {
  return useQuery({
    queryKey: billingKeys.pricing,
    queryFn: ({ signal }) => api.get(`${BASE}/pricing/`, { schema: pricingSchema, signal }),
  });
}

export function invoiceQuery(filters: Omit<ListFilters, "page">) {
  return {
    q: filters.q.trim() || undefined,
    plan: filters.plan || undefined,
    status: filters.status || undefined,
    school: filters.school || undefined,
  };
}

export function useInvoices(filters: ListFilters) {
  return useQuery({
    queryKey: billingKeys.invoices(filters),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/invoices/`, {
        query: { ...invoiceQuery(filters), page: filters.page, page_size: PAGE_SIZE },
        schema: invoiceListSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(number: string) {
  return useQuery({
    queryKey: billingKeys.invoice(number),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/invoices/${encodeURIComponent(number)}/`, {
        schema: invoiceDetailSchema,
        signal,
      }),
  });
}

export function usePayments(filters: ListFilters) {
  return useQuery({
    queryKey: billingKeys.payments(filters),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/payments/`, {
        query: {
          q: filters.q.trim() || undefined,
          method: filters.method || undefined,
          state: filters.status || undefined,
          page: filters.page,
          page_size: PAGE_SIZE,
        },
        schema: paginated(paymentSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useSubscriptions(filters: ListFilters) {
  return useQuery({
    queryKey: billingKeys.subscriptions(filters),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/subscriptions/`, {
        query: {
          q: filters.q.trim() || undefined,
          plan: filters.plan || undefined,
          status: filters.status || undefined,
          page: filters.page,
          page_size: PAGE_SIZE,
        },
        schema: paginated(subscriptionRowSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useSubscription(schoolId: string | null) {
  return useQuery({
    queryKey: billingKeys.subscription(schoolId ?? ""),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/subscriptions/${schoolId}/`, {
        schema: subscriptionDetailSchema,
        signal,
      }),
    enabled: schoolId !== null,
  });
}

export function useRenewals(from: string, to: string) {
  return useQuery({
    queryKey: billingKeys.renewals(from, to),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/renewals/`, { query: { from, to }, schema: renewalsSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

// --- changes ----------------------------------------------------------------------------------------

export interface PlanChanges {
  code: string;
  label: string;
  per: string;
  price_per_student: string;
  minimum_charge: string;
  grace_days: number;
  free_sms_credits: number;
  includes_optional_modules: boolean;
  available_for_new: boolean;
  is_active: boolean;
}

export interface PolicyChanges {
  after_grace: string;
  send_reminders: boolean;
  company_address: string;
  bank_details: string;
}

export function useSavePricing() {
  const client = useQueryClient();
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (body: { plans: PlanChanges[]; policy: PolicyChanges }) =>
      api.put(`${BASE}/pricing/`, body, { schema: pricingSchema }),
    onSuccess: (pricing) => {
      client.setQueryData(billingKeys.pricing, pricing);
      refresh();
    },
  });
}

export function useCreatePlan() {
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (plan: PlanChanges) => api.post(`${BASE}/plans/`, plan, { schema: planSchema }),
    onSuccess: () => refresh(),
  });
}

export interface AddOnInput {
  name: string;
  price: string;
  price_is_minimum: boolean;
  charge: string;
  applies_to: string;
  sms_credits: number;
  is_active: boolean;
}

export function useSaveAddOn(id: string | null) {
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (input: AddOnInput) =>
      id
        ? api.patch(`${BASE}/addons/${id}/`, input, { schema: addonSchema })
        : api.post(`${BASE}/addons/`, input, { schema: addonSchema }),
    onSuccess: () => refresh(),
  });
}

export function useDeleteAddOn() {
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${BASE}/addons/${id}/`),
    onSuccess: () => refresh(),
  });
}

export interface CreateInvoiceInput {
  school: string;
  kind: "next_period" | "custom";
  items: { description: string; quantity: number; unit_price: string }[];
  addons: { addon: string; quantity: number }[];
  students?: number;
  due_on?: string;
  send: boolean;
}

export function useCreateInvoice() {
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (input: CreateInvoiceInput) =>
      api.post(`${BASE}/invoices/`, input, { schema: invoiceDetailSchema }),
    onSuccess: () => refresh(),
  });
}

function useInvoiceChange(number: string) {
  const client = useQueryClient();
  const refresh = useRefreshBilling();
  return (invoice?: InvoiceDetail) => {
    if (invoice) client.setQueryData(billingKeys.invoice(number), invoice);
    refresh();
  };
}

export function useRemind(number: string) {
  const after = useInvoiceChange(number);
  return useMutation({
    mutationFn: () =>
      api.post(`${BASE}/invoices/${encodeURIComponent(number)}/remind/`, undefined, {
        schema: invoiceDetailSchema,
      }),
    onSuccess: after,
  });
}

export function useVoidInvoice(number: string) {
  const after = useInvoiceChange(number);
  return useMutation({
    mutationFn: (reason: string) =>
      api.post(
        `${BASE}/invoices/${encodeURIComponent(number)}/void/`,
        { reason },
        { schema: invoiceDetailSchema },
      ),
    onSuccess: after,
  });
}

export interface PaymentInput {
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

const recordedSchema = z.object({ payment: paymentSchema, invoice: invoiceDetailSchema });

/** Sent as a form, so the proof of payment (a file) can go with it. */
export function useRecordPayment(number: string) {
  const after = useInvoiceChange(number);
  return useMutation({
    mutationFn: (input: PaymentInput) => {
      const form = new FormData();
      form.set("amount", input.amount);
      form.set("received_on", input.received_on);
      form.set("method", input.method);
      form.set("network", input.network);
      form.set("reference", input.reference);
      form.set("note", input.note);
      form.set("restore_access", input.restore_access ? "true" : "false");
      form.set("email_receipt", input.email_receipt ? "true" : "false");
      if (input.proof) form.set("proof", input.proof);
      return postForm(
        `${BASE}/invoices/${encodeURIComponent(number)}/payments/`,
        form,
        recordedSchema,
      );
    },
    onSuccess: (result) => after(result.invoice),
  });
}

export function useReversePayment(number: string | null) {
  const client = useQueryClient();
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`${BASE}/payments/${id}/reverse/`, { reason }, { schema: paymentSchema }),
    onSuccess: () => {
      if (number) void client.invalidateQueries({ queryKey: billingKeys.invoice(number) });
      refresh();
    },
  });
}

export function useSendReminders() {
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (invoices?: string[]) =>
      api.post(`${BASE}/invoices/send-reminders/`, invoices ? { invoices } : {}, {
        schema: z.object({ sent: z.number(), already_reminded_today: z.number() }),
      }),
    onSuccess: () => refresh(),
  });
}

export function useUpdateSubscription(schoolId: string) {
  const client = useQueryClient();
  const refresh = useRefreshBilling();
  return useMutation({
    mutationFn: (changes: { next_plan?: string | null; discount?: string }) =>
      api.patch(`${BASE}/subscriptions/${schoolId}/`, changes, {
        schema: subscriptionDetailSchema,
      }),
    onSuccess: (detail) => {
      client.setQueryData(billingKeys.subscription(schoolId), detail);
      refresh();
    },
  });
}

export const exportPath = `${BASE}/invoices/export/`;

export function pdfPath(number: string): string {
  return `${BASE}/invoices/${encodeURIComponent(number)}/pdf/`;
}

export function proofPath(paymentId: string): string {
  return `${BASE}/payments/${paymentId}/proof/`;
}
