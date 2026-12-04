"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { meQueryKey } from "@/features/auth/session";
import { api } from "@/lib/api";

/**
 * The school's own subscription with KenteEdu (backend apps/billing/views.py): Settings →
 * Subscription (09/07) and Renew or change plan (09/08). These keep working in read-only mode
 * (09/09), so a school can always renew.
 */
const BILLING = "v1/billing";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

/** Money arrives as strings ("31200.00"). */
const money = z.union([z.string(), z.number()]).transform(String);

const planSchema = z.object({
  code: z.string(),
  label: z.string(),
  price_per_student: money,
  price_display: text,
  unit: text,
  per: z.string(),
  blurb: text,
  features: z.array(z.string()).default([]),
  saving_percent: z.number().default(0),
  current: z.boolean(),
  action: z.enum(["current", "switching", "switch_at_renewal"]),
});

export type BillingPlan = z.infer<typeof planSchema>;

const invoiceRowSchema = z.object({
  number: z.string(),
  period: text,
  students: z.number().nullable().default(null),
  total: money,
  balance: money,
  issued_on: z.string().nullable(),
  due_on: z.string().nullable(),
  paid_on: z.string().nullable(),
  status: z.string(),
  status_label: text,
  status_detail: text,
  pdf_url: text,
});

export type BillingInvoice = z.infer<typeof invoiceRowSchema>;

const nextInvoiceSchema = z.object({
  number: z.string().nullable(),
  amount: money,
  balance: money,
  due_on: z.string().nullable(),
  issued_on: z.string().nullable().optional(),
  period: text,
  students: z.number(),
  estimate: z.boolean(),
});

const detailsSchema = z.object({
  contact_name: text,
  contact_role: text,
  email: text,
  phone: text,
  phone_display: text,
  tax_id: text,
  method: text,
  method_label: text,
  momo_network: text,
  momo_number: text,
  momo_number_display: text,
});

export type BillingDetails = z.infer<typeof detailsSchema>;

const choiceSchema = z.object({ code: z.string(), label: z.string() });

const noticeSchema = z.object({
  kind: z.string(),
  title: z.string(),
  message: z.string(),
  action: text,
});

export const billingPageSchema = z.object({
  subscription: z
    .object({
      plan: z.object({ code: z.string(), label: z.string() }),
      next_plan: z.object({ code: z.string(), label: z.string() }).nullable(),
      status: z.string(),
      status_label: text,
      period: z.object({
        label: text,
        starts_on: z.string().nullable(),
        ends_on: z.string().nullable(),
      }),
      renews_on: z.string().nullable(),
      trial_ends_on: z.string().nullable(),
      students_billed: z.number().nullable().default(null),
      next_invoice: nextInvoiceSchema.nullable(),
    })
    .nullable(),
  plans: z.array(planSchema),
  history: z.array(invoiceRowSchema),
  billing_details: detailsSchema.optional(),
  sms: z
    .object({
      allowance: z.number(),
      used: z.number(),
      left: z.number(),
      since: z.string(),
      until: z.string(),
    })
    .nullable()
    .optional(),
  payment: z
    .object({
      online: z.boolean(),
      methods: z.array(choiceSchema),
      networks: z.array(choiceSchema),
      public_key: text,
    })
    .optional(),
  notice: noticeSchema.nullable(),
  footnote: text,
});

export type BillingPage = z.infer<typeof billingPageSchema>;

const quoteSchema = z.object({
  plan: z.object({
    code: z.string(),
    label: z.string(),
    per: z.string(),
    price_per_student: money,
    unit: text,
  }),
  period: z.object({
    starts_on: z.string(),
    ends_on: z.string(),
    label: text,
    terms: z.number().default(1),
    estimated: z.boolean().default(false),
  }),
  students: z.number(),
  students_counted: z.number(),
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
  tax_note: text,
  credit: money,
  total: money,
  paid: money,
  balance: money,
  paying_late: z.boolean(),
  invoice: z.string().nullable(),
  note: text,
});

export type Quote = z.infer<typeof quoteSchema>;

const checkoutResultSchema = z.object({
  method: z.string(),
  invoice: z.string(),
  amount: money,
  message: text,
  bank_details: text.optional(),
  checkout: z
    .object({
      reference: z.string(),
      authorization_url: z.string(),
      access_code: text,
      public_key: text,
    })
    .optional(),
});

export type CheckoutResult = z.infer<typeof checkoutResultSchema>;

const verifySchema = z.object({
  reference: z.string(),
  /** pending, paid, failed or abandoned. */
  status: z.string(),
  status_label: text,
  amount: money,
  invoice: z.string(),
  receipt_number: z.string().nullable(),
  message: text,
});

export type Verification = z.infer<typeof verifySchema>;

export const billingKeys = {
  all: ["school", "billing"] as const,
  page: ["school", "billing", "page"] as const,
  quote: (plan: string, students: number | null) =>
    ["school", "billing", "quote", plan, students] as const,
  verify: (reference: string) => ["school", "billing", "verify", reference] as const,
};

export function useBilling(enabled = true) {
  return useQuery({
    queryKey: billingKeys.page,
    queryFn: ({ signal }) => api.get(`${BILLING}/`, { schema: billingPageSchema, signal }),
    enabled,
  });
}

/** The order summary for a plan and student count (null: the API's own count). */
export function useQuote(plan: string, students: number | null) {
  return useQuery({
    queryKey: billingKeys.quote(plan, students),
    queryFn: ({ signal }) =>
      api.get(`${BILLING}/quote/`, {
        query: { plan, students: students ?? undefined },
        schema: quoteSchema,
        signal,
      }),
    enabled: plan !== "",
    retry: false,
    placeholderData: (previous) => previous,
  });
}

export interface CheckoutInput {
  plan: string;
  students: number;
  method: string;
  network: string;
  phone: string;
}

export function useCheckout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CheckoutInput) =>
      api.post(`${BILLING}/checkout/`, input, { schema: checkoutResultSchema }),
    // The invoice may have been issued or replaced: the page and history follow.
    onSettled: () => void client.invalidateQueries({ queryKey: billingKeys.page }),
  });
}

/**
 * Back from Paystack (?checkout=<reference>): ask whether the payment went through. A
 * pending one is asked again every 4 seconds for up to a minute.
 */
export function useVerifyCheckout(reference: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: billingKeys.verify(reference),
    queryFn: async () => {
      const result = await api.post(
        `${BILLING}/checkout/${encodeURIComponent(reference)}/verify/`,
        undefined,
        {
          schema: verifySchema,
        },
      );
      if (result.status === "paid") {
        void client.invalidateQueries({ queryKey: billingKeys.page });
        // Paying can lift read-only mode and clears the banner.
        void client.invalidateQueries({ queryKey: meQueryKey });
      }
      return result;
    },
    enabled: reference !== "",
    retry: false,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.status !== "pending") return false;
      return query.state.dataUpdateCount < 15 ? 4000 : false;
    },
  });
}

export function useSwitchPlan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (plan: string | null) =>
      api.post(`${BILLING}/plan/`, { plan }, { schema: billingPageSchema }),
    onSuccess: (page) => client.setQueryData(billingKeys.page, page),
  });
}

export type DetailsInput = Partial<
  Pick<
    BillingDetails,
    "contact_name" | "contact_role" | "email" | "phone" | "tax_id" | "momo_network" | "momo_number"
  >
>;

export function useSaveBillingDetails() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: DetailsInput) =>
      api.patch(`${BILLING}/details/`, input, { schema: detailsSchema }),
    onSuccess: (details) =>
      client.setQueryData<BillingPage>(billingKeys.page, (page) =>
        page ? { ...page, billing_details: details } : page,
      ),
  });
}
