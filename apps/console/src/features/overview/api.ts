"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

/** Money comes as a string ("31200.00"); numbers can come either way in older builds. */
const money = z.union([z.string(), z.number()]).transform(String);

const renewalSchema = z.object({
  school: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  plan: z.object({ code: z.string(), label: z.string(), per: z.string() }),
  renews_on: z.string(),
  amount: money.nullable(),
  invoice: z.string().nullable(),
  status: z.enum(["paid", "invoice_sent", "due_soon", "overdue"]),
  status_label: z.string(),
});

export type Renewal = z.infer<typeof renewalSchema>;

const activitySchema = z.object({
  occurred_at: z.string(),
  action: z.string().default(""),
  category: z.string().default(""),
  action_label: z.string(),
  title: z.string(),
  summary: z.string(),
  who: z.string().nullable(),
});

export type Activity = z.infer<typeof activitySchema>;

export const overviewSchema = z.object({
  today: z.string(),
  onboarding: z.object({ new: z.number(), in_progress: z.number(), approved: z.number() }),
  recent_activity: z.array(activitySchema),
  jobs: z.object({ queued: z.number().nullable() }),
  schools: z.object({
    total: z.number(),
    active: z.number(),
    trial: z.number(),
    read_only: z.number(),
    suspended: z.number(),
  }),
  billing: z
    .object({
      revenue_this_term: z.object({ amount: money, collected_percent: z.number() }),
      renewals_30_days: z.object({ count: z.number(), due: money }),
      upcoming_renewals: z.array(renewalSchema),
      plan_mix: z.array(z.object({ code: z.string(), label: z.string(), schools: z.number() })),
      students_billed: z.number(),
    })
    .nullable(),
  infrastructure: z.object({
    school_databases: z.number(),
    migration_failed: z.number(),
    backups: z.string(),
    last_backup_at: z.string().nullable().default(null),
  }),
});

export type Overview = z.infer<typeof overviewSchema>;

export function useOverview() {
  return useQuery({
    queryKey: ["console", "overview"],
    queryFn: ({ signal }) => api.get(`${CONSOLE}/overview/`, { schema: overviewSchema, signal }),
    refetchInterval: 120_000,
  });
}

/** "38 active · 3 trial · 1 read-only" (statuses with nobody in them are left out). */
export function schoolBreakdown(schools: Overview["schools"]): string {
  const parts = [
    [schools.active, "active"],
    [schools.trial, "trial"],
    [schools.read_only, "read-only"],
    [schools.suspended, "suspended"],
  ] as const;
  const shown = parts.filter(([n], index) => n > 0 || index === 0);
  return shown.map(([n, label]) => `${n} ${label}`).join(" · ");
}
