"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

/** A school's support tools (backend apps/support/views.py) and Extend trial / grace
 * (apps/billing/console_views.py ExtendView). */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const supportSessionSchema = z.object({
  id: z.string(),
  staff_name: z.string(),
  reason: z.string(),
  status: z.string(),
  status_label: z.string(),
  requested_at: text,
  request_expires_at: text,
  approved_at: text,
  approved_by: text,
  expires_at: text,
  started_at: text,
  ended_at: text,
  ended_by: text,
  decline_note: text,
  mine: z.boolean().default(false),
});

export type SupportSession = z.infer<typeof supportSessionSchema>;

const supportSchema = z.object({
  may_request: z.boolean(),
  needs_approval: z.boolean(),
  super_admin_only: z.boolean(),
  sessions: z.array(supportSessionSchema),
});

export type SupportState = z.infer<typeof supportSchema>;

const adminSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  email: text,
  phone: text,
  role: z.string(),
  status: z.string(),
  last_active_at: text,
  two_step: z.boolean(),
});

export type SchoolAdmin = z.infer<typeof adminSchema>;

const count = z.object({ count: z.number(), bytes: z.number().nullable() });
const people = z.object({
  active: z.number(),
  invited: z.number(),
  suspended: z.number(),
  used_last_30_days: z.number(),
});

const usageSchema = z.object({
  available: z.boolean(),
  checked_at: text,
  sms: z
    .object({
      used: z.number(),
      allowance: z.number(),
      left: z.number(),
      since: z.string(),
      until: z.string(),
    })
    .nullish()
    .transform((value) => value ?? null),
  storage: z
    .object({
      documents: count,
      newsletter_pictures: count,
      attachments: count,
      photos: count,
      database_bytes: z.number().nullable(),
    })
    .optional(),
  accounts: z.object({ staff: people, parent: people, student: people }).optional(),
  students: z
    .object({
      active: z.number(),
      billed: z.number(),
      estimated: z.number(),
      over_billed_by: z.number(),
    })
    .optional(),
});

export type Usage = z.infer<typeof usageSchema>;

const extendSchema = z.object({
  max_days: z.number(),
  trial: z.object({ can: z.boolean(), ends_on: z.string().nullable() }),
  grace: z.object({
    can: z.boolean(),
    held: text,
    invoices: z.array(
      z.object({
        number: z.string(),
        due_on: z.string(),
        grace_ends_on: z.string(),
        balance: z.string(),
        overdue: z.boolean(),
      }),
    ),
  }),
});

export type ExtendOptions = z.infer<typeof extendSchema>;

const keys = {
  support: (id: string) => ["console", "schools", id, "support"] as const,
  admins: (id: string) => ["console", "schools", id, "admins"] as const,
  usage: (id: string) => ["console", "schools", id, "usage"] as const,
  extend: (id: string) => ["console", "schools", id, "extend"] as const,
};

const base = (id: string) => `${CONSOLE}/schools/${id}`;

export function useSupport(schoolId: string) {
  return useQuery({
    queryKey: keys.support(schoolId),
    queryFn: ({ signal }) =>
      api.get(`${base(schoolId)}/support/`, { schema: supportSchema, signal }),
    // While a request waits for the school, its answer shows up here.
    refetchInterval: (query) =>
      query.state.data?.sessions.some((s) => s.mine && s.status === "requested") ? 5000 : false,
  });
}

export function useAskSupport(schoolId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) =>
      api.post(`${base(schoolId)}/support/`, { reason }, { schema: supportSessionSchema }),
    onSuccess: () => void client.invalidateQueries({ queryKey: keys.support(schoolId) }),
  });
}

export function useSupportLink(schoolId: string) {
  return useMutation({
    mutationFn: (sessionId: string) =>
      api.post(`${base(schoolId)}/support/${sessionId}/open/`, undefined, {
        schema: z.object({ url: z.string() }),
      }),
  });
}

export function useEndSupport(schoolId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      api.post(`${base(schoolId)}/support/${sessionId}/end/`, undefined, {
        schema: supportSessionSchema,
      }),
    onSuccess: () => void client.invalidateQueries({ queryKey: keys.support(schoolId) }),
  });
}

export function useSchoolAdmins(schoolId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.admins(schoolId),
    queryFn: ({ signal }) =>
      api.get(`${base(schoolId)}/admins/`, {
        schema: z.object({ available: z.boolean(), admins: z.array(adminSchema) }),
        signal,
      }),
    enabled,
  });
}

export function useResetAdmin(schoolId: string) {
  return useMutation({
    mutationFn: (accountId: string) =>
      api.post(`${base(schoolId)}/admins/${accountId}/reset-password/`, undefined, {
        schema: z.object({ sent_by: z.array(z.string()) }),
      }),
  });
}

export function useUsage(schoolId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.usage(schoolId),
    queryFn: ({ signal }) => api.get(`${base(schoolId)}/usage/`, { schema: usageSchema, signal }),
    enabled,
  });
}

export function useRecountUsage(schoolId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.get(`${base(schoolId)}/usage/`, { query: { fresh: "1" }, schema: usageSchema }),
    onSuccess: (usage) => client.setQueryData(keys.usage(schoolId), usage),
  });
}

export function useExtendOptions(schoolId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.extend(schoolId),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/billing/subscriptions/${schoolId}/extend/`, {
        schema: extendSchema,
        signal,
      }),
    enabled,
  });
}

export function useExtend(schoolId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { kind: "trial" | "grace"; days: number; reason: string }) =>
      api.post(`${CONSOLE}/billing/subscriptions/${schoolId}/extend/`, body, {
        schema: extendSchema,
      }),
    onSuccess: (options) => {
      client.setQueryData(keys.extend(schoolId), options);
      // The school's status, renewal and invoices change.
      void client.invalidateQueries({ queryKey: ["console", "schools"] });
      void client.invalidateQueries({ queryKey: ["console", "billing"] });
    },
  });
}
