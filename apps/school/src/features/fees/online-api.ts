"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

import { feeKeys } from "./api";

/**
 * Parents paying fees online (Paystack's checkout): backend apps/fees/services/online.py.
 * Money is a string, as in the rest of fees.
 */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const optionsSchema = z.object({
  available: z.boolean(),
  reason: text,
  balance: z.string(),
  allow_part: z.boolean(),
  minimum: z.string(),
  choices: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      amount: z.string(),
      due_on: text,
    }),
  ),
  methods: z.array(z.object({ key: z.string(), label: z.string() })),
  pending: z
    .object({ reference: z.string(), amount: z.string(), created_at: z.string() })
    .nullable(),
});

export type PayOptions = z.infer<typeof optionsSchema>;

const startedSchema = z.object({
  reference: z.string(),
  authorization_url: z.string(),
  amount: z.string(),
});

const checkoutSchema = z.object({
  reference: z.string(),
  status: z.enum(["pending", "paid", "failed", "abandoned", "attention"]),
  status_label: text,
  amount: z.string(),
  method: text,
  message: text,
  invoice: z.object({ id: z.string(), number: z.string(), balance: z.string() }),
  payment: z.object({ id: z.string(), receipt_number: z.string() }).nullable(),
});

export type OnlineCheckout = z.infer<typeof checkoutSchema>;

export const onlineKeys = {
  options: (invoice: string) => ["school", "fees", "pay-online", invoice] as const,
  verify: (reference: string) => ["school", "fees", "online", reference] as const,
};

export function usePayOptions(invoice: string, enabled = true) {
  return useQuery({
    queryKey: onlineKeys.options(invoice),
    queryFn: ({ signal }) =>
      api.get(`v1/fees/invoices/${invoice}/pay-online/`, { schema: optionsSchema, signal }),
    enabled,
  });
}

export function useStartPayment(invoice: string) {
  return useMutation({
    mutationFn: (body: { amount: string; method: string }) =>
      api.post(`v1/fees/invoices/${invoice}/pay-online/`, body, { schema: startedSchema }),
  });
}

/** Back from Paystack: asks every 4 seconds for a minute while it's still waiting. */
export function useVerifyPayment(reference: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: onlineKeys.verify(reference),
    queryFn: async () => {
      const result = await api.post(
        `v1/fees/online/${encodeURIComponent(reference)}/verify/`,
        undefined,
        { schema: checkoutSchema },
      );
      if (result.status !== "pending") {
        void client.invalidateQueries({ queryKey: feeKeys.invoice(result.invoice.id) });
        void client.invalidateQueries({ queryKey: onlineKeys.options(result.invoice.id) });
        void client.invalidateQueries({ queryKey: ["school", "fees", "children"] });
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
