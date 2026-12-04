"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

/** System health: the deploy checks (backend apps/core/readiness.py). */

const checkSchema = z.object({
  key: z.string(),
  area: z.string(),
  label: z.string(),
  status: z.enum(["ok", "warn", "fail"]),
  detail: z.string(),
  fix: z.string(),
});

export type HealthCheck = z.infer<typeof checkSchema>;

const reportSchema = z.object({
  checked_at: z.string(),
  probed: z.boolean(),
  release: z.string(),
  environment: z.string(),
  totals: z.object({ ok: z.number(), warn: z.number(), fail: z.number() }),
  areas: z.array(z.object({ key: z.string(), label: z.string(), checks: z.array(checkSchema) })),
});

export type HealthReport = z.infer<typeof reportSchema>;

const KEY = ["console", "system", "health"] as const;

export function useHealth() {
  return useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => api.get(`${CONSOLE}/system/health/`, { schema: reportSchema, signal }),
  });
}

/** Also try each provider's keys (Resend, Arkesel, Paystack, the buckets): a few seconds. */
export function useProbe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.get(`${CONSOLE}/system/health/`, { query: { probe: "1" }, schema: reportSchema }),
    onSuccess: (report) => client.setQueryData(KEY, report),
  });
}
