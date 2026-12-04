"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Fees & payments (08/01, 08/02, 08/11, 08/12): backend apps/fees/views.py. Money is a string. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });
const money = z.string();

const studentSchema = z.object({ id: z.string(), full_name: z.string(), admission_number: text });

export const invoiceRowSchema = z.object({
  id: z.string(),
  number: z.string(),
  student: studentSchema,
  class_name: text,
  term: ref,
  issued_on: text,
  due_on: text,
  total: money,
  paid: money,
  balance: money,
  status: z.string(),
  status_label: text,
  days_late: z.number(),
  sent_at: text,
});

export type InvoiceRow = z.infer<typeof invoiceRowSchema>;

export const paymentSchema = z.object({
  id: z.string(),
  receipt_number: z.string(),
  invoice: z.object({ id: z.string(), number: z.string() }),
  student: studentSchema,
  class_name: text,
  amount: money,
  paid_on: z.string(),
  method: z.string(),
  method_label: text,
  network: text,
  network_label: text,
  reference: text,
  payer_phone: text,
  note: text,
  state: z.string(),
  received_by: text,
  reversed_at: text,
  reverse_reason: text,
  created_at: z.string(),
  online: z.boolean().default(false),
});

export type Payment = z.infer<typeof paymentSchema>;

const invoiceSchema = invoiceRowSchema.extend({
  lines: z.array(z.object({ description: z.string(), amount: money, kind: text })),
  payments: z.array(paymentSchema),
  plan: z
    .object({
      instalments: z.array(
        z.object({ due_on: z.string(), amount: z.union([z.string(), z.number()]) }),
      ),
      note: text,
      created_at: text,
    })
    .nullable(),
  carried_from: z.array(z.string()),
  carried_to: z.string().nullable(),
  last_reminder: text,
  allow_part_payments: z.boolean(),
  max_instalments: z.number().nullable(),
  online_problems: z
    .array(
      z.object({ reference: z.string(), amount: money, problem: text, created_at: z.string() }),
    )
    .default([]),
});

export type Invoice = z.infer<typeof invoiceSchema>;

const itemSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  amount: money,
  required: z.boolean(),
  who_pays: z.string(),
  who_pays_label: text,
  is_tuition: z.boolean(),
});

export const structureSchema = z.object({
  id: z.string(),
  name: z.string(),
  term: ref,
  levels: z.array(ref),
  due_on: z.string().nullable(),
  status: z.string(),
  status_label: text,
  allow_part_payments: z.boolean(),
  max_instalments: z.number().nullable(),
  late_fee: z.string().nullable(),
  sibling_discount: z.boolean(),
  // Multi-Campus: for one campus's classes (none: every campus).
  campus: ref.nullish(),
  items: z.array(itemSchema),
  required_total: money,
  invoices: z.number(),
});

export type Structure = z.infer<typeof structureSchema>;

const overviewSchema = z.object({
  term: ref,
  expected: money,
  collected: money,
  collected_rate: z.number().nullable(),
  outstanding: money,
  owing_students: z.number(),
  overdue_students: z.number(),
  today: z.object({ amount: money, count: z.number(), momo: z.number() }),
  by_method: z.array(
    z.object({ method: z.string(), label: z.string(), count: z.number(), amount: money }),
  ),
  by_stage: z.array(
    z.object({
      name: z.string(),
      expected: money,
      collected: money,
      students: z.number(),
      rate: z.number().nullable(),
    }),
  ),
  recent_payments: z.array(paymentSchema),
  fee_grid: z.object({
    structures: z.array(
      z.object({ id: z.string(), name: z.string(), levels: z.array(z.string()) }),
    ),
    items: z.array(
      z.object({
        name: z.string(),
        amounts: z.record(z.string(), money),
        required: z.boolean(),
        who_pays: z.string(),
        frequency: text,
      }),
    ),
  }),
});

export type Overview = z.infer<typeof overviewSchema>;

const previewSchema = z.object({
  term: ref,
  already_invoiced: z.number(),
  students: z.number(),
  total: money,
  groups: z.array(
    z.object({
      structure: ref,
      levels: z.array(z.string()),
      students: z.number(),
      per_student: money,
      total: money,
      discounts: money,
      with_discount: z.number(),
      carried: z.number(),
    }),
  ),
});

export type InvoicePreview = z.infer<typeof previewSchema>;

export const feeKeys = {
  all: ["school", "fees"] as const,
  overview: (term: string) => ["school", "fees", "overview", term] as const,
  structures: (term: string) => ["school", "fees", "structures", term] as const,
  structure: (id: string) => ["school", "fees", "structure", id] as const,
  invoices: (query: Record<string, string | undefined>) =>
    ["school", "fees", "invoices", query] as const,
  invoice: (id: string) => ["school", "fees", "invoice", id] as const,
  payments: (query: Record<string, string | undefined>) =>
    ["school", "fees", "payments", query] as const,
  preview: (term: string) => ["school", "fees", "preview", term] as const,
};

const opt = (value: string) => value || undefined;

export function useFeesOverview(term: string, enabled = true) {
  return useQuery({
    queryKey: feeKeys.overview(term),
    queryFn: ({ signal }) =>
      api.get("v1/fees/overview/", { query: { term: opt(term) }, schema: overviewSchema, signal }),
    placeholderData: keepPreviousData,
    enabled,
    retry: false,
  });
}

export function useStructures(term: string) {
  return useQuery({
    queryKey: feeKeys.structures(term),
    queryFn: ({ signal }) =>
      api.get("v1/fees/structures/", {
        query: { term: opt(term) },
        schema: z.array(structureSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useStructure(id: string) {
  return useQuery({
    queryKey: feeKeys.structure(id),
    queryFn: ({ signal }) =>
      api.get(`v1/fees/structures/${id}/`, { schema: structureSchema, signal }),
    enabled: id !== "",
    retry: false,
  });
}

export type InvoiceQuery = {
  term?: string;
  status?: string;
  class?: string;
  q?: string;
  page?: string;
};

export function useInvoices(query: InvoiceQuery, enabled = true) {
  return useQuery({
    queryKey: feeKeys.invoices(query),
    queryFn: ({ signal }) =>
      api.get("v1/fees/invoices/", { query, schema: paginated(invoiceRowSchema), signal }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: feeKeys.invoice(id),
    queryFn: ({ signal }) => api.get(`v1/fees/invoices/${id}/`, { schema: invoiceSchema, signal }),
    enabled: id !== "",
    retry: false,
  });
}

export type PaymentQuery = {
  method?: string;
  from?: string;
  to?: string;
  state?: string;
  q?: string;
  page?: string;
};

export function usePayments(query: PaymentQuery) {
  return useQuery({
    queryKey: feeKeys.payments(query),
    queryFn: ({ signal }) =>
      api.get("v1/fees/payments/", { query, schema: paginated(paymentSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

/** What generating would make. While a run is going, ask again every 3 seconds. */
export function useInvoicePreview(term: string, polling: boolean) {
  return useQuery({
    queryKey: feeKeys.preview(term),
    queryFn: ({ signal }) =>
      api.get("v1/fees/invoices/preview/", {
        query: { term: opt(term) },
        schema: previewSchema,
        signal,
      }),
    refetchInterval: polling ? 3_000 : false,
    retry: false,
  });
}

function useAfterFees() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: feeKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

export function useSaveStructure() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/fees/structures/${id}/`, body, { schema: structureSchema })
        : api.post("v1/fees/structures/", body, { schema: structureSchema }),
    onSuccess: after,
  });
}

export function useDeleteStructure() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/fees/structures/${id}/`),
    onSuccess: after,
  });
}

export function useCopyStructure() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({ id, term }: { id: string; term: string }) =>
      api.post(`v1/fees/structures/${id}/copy/`, { term }, { schema: structureSchema }),
    onSuccess: after,
  });
}

export function useGenerateInvoices() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (body: { term?: string; carry_balances: boolean; send: boolean }) =>
      api.post("v1/fees/invoices/generate/", body, {
        schema: z.object({ queued: z.boolean(), term: ref }),
      }),
    onSuccess: after,
  });
}

export function useCancelInvoice() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`v1/fees/invoices/${id}/cancel/`, { reason }, { schema: invoiceSchema }),
    onSuccess: after,
  });
}

const remindSchema = z.object({ sent: z.number(), skipped: z.number() });

export function useRemindInvoice() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/fees/invoices/${id}/remind/`, undefined, { schema: remindSchema }),
    onSuccess: after,
  });
}

export function useRemindOverdue() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: () =>
      api.post("v1/fees/defaulters/remind/", { all_overdue: true }, { schema: remindSchema }),
    onSuccess: after,
  });
}

export interface PaymentBody {
  invoice: string;
  amount: string;
  method: string;
  network: string;
  reference: string;
  payer_phone: string;
  paid_on: string;
  note: string;
  send_receipt: boolean;
}

export function useRecordPayment() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (body: PaymentBody) =>
      api.post("v1/fees/payments/", body, {
        schema: z.object({ payment: paymentSchema, invoice: invoiceRowSchema }),
      }),
    onSuccess: after,
  });
}

export function useReversePayment() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`v1/fees/payments/${id}/reverse/`, { reason }, { schema: paymentSchema }),
    onSuccess: after,
  });
}

export function useResendReceipt() {
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/fees/payments/${id}/resend/`, undefined, {
        schema: z.object({ sms: z.number(), email: z.number(), app: z.number() }),
      }),
  });
}

const termsSchema = z.object({
  current: z.string().nullable(),
  results: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      year: text,
      label: z.string(),
      starts_on: z.string(),
      ends_on: z.string(),
    }),
  ),
});

export type FeeTerms = z.infer<typeof termsSchema>;

/** The current year's terms and the next (draft) year's: what fees are set for. */
export function useFeeTerms(enabled = true) {
  return useQuery({
    queryKey: ["school", "fees", "terms"] as const,
    queryFn: ({ signal }) => api.get("v1/fees/terms/", { schema: termsSchema, signal }),
    staleTime: 60_000,
    enabled,
  });
}

// --- discounts & scholarships (08/13) -------------------------------------------------------------

const discountSchema = z.object({
  id: z.string(),
  name: z.string(),
  rule: z.string(),
  rule_label: text,
  kind: z.string(),
  value: z.string(),
  applies_to: z.string(),
  description: text,
  from_term: ref.nullable(),
  until_term: ref.nullable(),
  early_until: z.string().nullable(),
  needs_approval: z.boolean(),
  /** Added or changed by the fees office: applies to nobody until a School Admin approves. */
  awaiting_approval: z.boolean().default(false),
  approved_by: z.string().nullish(),
  active: z.boolean(),
  students_this_term: z.number().nullable(),
  chosen_students: z.number().nullable(),
  waiting_approval: z.number().nullable(),
});

export type Discount = z.infer<typeof discountSchema>;

const discountsSchema = z.object({
  students_with_discount: z.number(),
  share_of_students: z.number().nullable(),
  value_this_term: money,
  scholarships: z.number(),
  waiting_approval: z.number(),
  can_approve: z.boolean(),
  results: z.array(discountSchema),
});

const discountDetailSchema = discountSchema.extend({
  students: z.array(studentSchema.extend({ approved: z.boolean(), approved_at: text })),
});

export type DiscountDetail = z.infer<typeof discountDetailSchema>;

export function useDiscounts(term: string) {
  return useQuery({
    queryKey: ["school", "fees", "discounts", term] as const,
    queryFn: ({ signal }) =>
      api.get("v1/fees/discounts/", {
        query: { term: opt(term) },
        schema: discountsSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useDiscount(id: string) {
  return useQuery({
    queryKey: ["school", "fees", "discount", id] as const,
    queryFn: ({ signal }) =>
      api.get(`v1/fees/discounts/${id}/`, { schema: discountDetailSchema, signal }),
    enabled: id !== "",
    retry: false,
  });
}

export function useSaveDiscount() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/fees/discounts/${id}/`, body, { schema: discountSchema })
        : api.post("v1/fees/discounts/", body, { schema: discountSchema }),
    onSuccess: after,
  });
}

export function useDeleteDiscount() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/fees/discounts/${id}/`),
    onSuccess: after,
  });
}

export function useApproveDiscount() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/fees/discounts/${id}/approve/`, undefined, {
        schema: z.object({ approved: z.number() }),
      }),
    onSuccess: after,
  });
}

// --- defaulters and payment plans (08/14) ---------------------------------------------------------

const defaulterSchema = invoiceRowSchema.extend({
  last_reminder: text,
  promised: z.boolean(),
  over_30_days: z.boolean(),
});

export type Defaulter = z.infer<typeof defaulterSchema>;

const defaultersSchema = paginated(defaulterSchema).extend({
  summary: z.object({
    students: z.number(),
    owed: money,
    over_30_days: z.number(),
    promised: z.number(),
    reminded_today: z.number(),
  }),
});

export type DefaulterQuery = {
  term?: string;
  class?: string;
  min_owed?: string;
  days_late?: string;
  promised?: string;
  q?: string;
  page?: string;
};

export function useDefaulters(query: DefaulterQuery) {
  return useQuery({
    queryKey: ["school", "fees", "defaulters", query] as const,
    queryFn: ({ signal }) =>
      api.get("v1/fees/defaulters/", { query, schema: defaultersSchema, signal }),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useRemindInvoices() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: (invoices: string[]) =>
      api.post("v1/fees/defaulters/remind/", { invoices }, { schema: remindSchema }),
    onSuccess: after,
  });
}

export function useSavePlan() {
  const after = useAfterFees();
  return useMutation({
    mutationFn: ({
      id,
      instalments,
      note,
    }: {
      id: string;
      instalments: { due_on: string; amount: string }[];
      note: string;
    }) => api.put(`v1/fees/invoices/${id}/plan/`, { instalments, note }, { schema: invoiceSchema }),
    onSuccess: after,
  });
}

// --- parents (their children's fees) --------------------------------------------------------------

const childSchema = studentSchema.extend({
  balance: money,
  pay_online: z.boolean().default(false),
  invoices: z.array(invoiceRowSchema),
  payments: z.array(paymentSchema),
});

export type ChildFees = z.infer<typeof childSchema>;

export function useChildrenFees(enabled = true) {
  return useQuery({
    queryKey: ["school", "fees", "children"] as const,
    queryFn: ({ signal }) => api.get("v1/fees/children/", { schema: z.array(childSchema), signal }),
    enabled,
  });
}
