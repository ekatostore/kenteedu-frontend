"use client";

import { paginated, type QueryParams } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/**
 * Settings → Audit log (09/05), Recycle bin (09/06) and Integrations (09/12). Backend:
 * apps/audit/school_views.py and apps/school/settings_views.py.
 */
const SETTINGS = "v1/settings";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const extrasKeys = {
  audit: ["school", "settings", "audit-log"] as const,
  auditList: (query: QueryParams) => ["school", "settings", "audit-log", "list", query] as const,
  auditPeople: ["school", "settings", "audit-log", "people"] as const,
  bin: ["school", "settings", "recycle-bin"] as const,
  binList: (query: QueryParams) => ["school", "settings", "recycle-bin", "list", query] as const,
  integrations: ["school", "settings", "integrations"] as const,
};

// --- Audit log --------------------------------------------------------------------------------

const auditEventSchema = z.object({
  id: z.number(),
  occurred_at: z.string(),
  who: z.string(),
  role: text,
  action: z.string(),
  action_label: z.string(),
  category: text,
  target_type: text,
  target_label: text,
  summary: text,
  ip: text,
});

export type AuditEvent = z.infer<typeof auditEventSchema>;

const choiceSchema = z.object({ key: z.string(), label: z.string() });

const auditPageSchema = paginated(auditEventSchema).extend({
  categories: z.array(choiceSchema).default([]),
  kept_for_years: z.number().default(7),
});

const personSchema = z.object({ id: z.string(), name: z.string(), role: text });

export type AuditPerson = z.infer<typeof personSchema>;

export function useAuditLog(query: QueryParams) {
  return useQuery({
    queryKey: extrasKeys.auditList(query),
    queryFn: ({ signal }) =>
      api.get(`${SETTINGS}/audit-log/`, { query, schema: auditPageSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useAuditPeople() {
  return useQuery({
    queryKey: extrasKeys.auditPeople,
    queryFn: async ({ signal }) =>
      (
        await api.get(`${SETTINGS}/audit-log/people/`, {
          schema: z.object({ results: z.array(personSchema) }),
          signal,
        })
      ).results,
    staleTime: 5 * 60_000,
  });
}

export const AUDIT_EXPORT_PATH = `${SETTINGS}/audit-log/export/`;

// --- Recycle bin ------------------------------------------------------------------------------

const binItemSchema = z.object({
  id: z.string(),
  type: z.string(),
  type_label: z.string(),
  name: z.string(),
  detail: text,
  deleted_at: z.string(),
  deleted_by: text,
  removed_on: z.string(),
  days_left: z.number(),
  linked: z.number().default(0),
  note: text,
});

export type BinItem = z.infer<typeof binItemSchema>;

const binPageSchema = paginated(binItemSchema).extend({
  types: z.array(choiceSchema.extend({ count: z.number() })).default([]),
  keep_days: z.number().default(30),
});

const failureSchema = z.object({ id: z.string(), message: z.string() });

const restoredSchema = z.object({
  restored: z.array(z.string()),
  failed: z.array(failureSchema),
});

const deletedSchema = z.object({
  deleted: z.array(z.string()),
  failed: z.array(failureSchema),
});

export interface BinOutcome {
  done: string[];
  failed: { id: string; message: string }[];
}

export function useRecycleBin(query: QueryParams) {
  return useQuery({
    queryKey: extrasKeys.binList(query),
    queryFn: ({ signal }) =>
      api.get(`${SETTINGS}/recycle-bin/`, { query, schema: binPageSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Restoring or deleting for good: the bin, and every list the items come back to. */
export function useBinAction(kind: "restore" | "purge") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (items: string[]): Promise<BinOutcome> => {
      if (kind === "restore") {
        const result = await api.post(
          `${SETTINGS}/recycle-bin/restore/`,
          { items },
          { schema: restoredSchema },
        );
        return { done: result.restored, failed: result.failed };
      }
      const result = await api.post(
        `${SETTINGS}/recycle-bin/purge/`,
        { items },
        { schema: deletedSchema },
      );
      return { done: result.deleted, failed: result.failed };
    },
    onSuccess: (outcome) => {
      void client.invalidateQueries({ queryKey: extrasKeys.bin });
      void client.invalidateQueries({ queryKey: extrasKeys.audit });
      if (kind === "restore" && outcome.done.length > 0) {
        // Classes, subjects, fees, announcements…: whatever came back shows up again.
        void client.invalidateQueries({ queryKey: ["school"] });
      }
    },
  });
}

// --- Integrations -----------------------------------------------------------------------------

const settlementSchema = z.object({
  kind: z.string(),
  kind_label: text,
  bank_code: text,
  bank_name: text,
  account_number: text,
  account_name: text,
  business_name: text,
  changed_at: text,
});

export type Settlement = z.infer<typeof settlementSchema>;

const paymentsSchema = z.object({
  provider: z.string(),
  available: z.boolean(),
  fees_module: z.boolean().default(false),
  enabled: z.boolean().default(false),
  settlement: settlementSchema.nullable().default(null),
  school_pays_fee: z.boolean().default(true),
  platform_percent: z.number().default(0),
  attention: z
    .array(
      z.object({
        reference: z.string(),
        amount: z.string(),
        invoice: z.object({ id: z.string(), number: z.string() }),
        student: text,
        problem: text,
        created_at: z.string(),
      }),
    )
    .default([]),
  attention_count: z.number().default(0),
  note: text,
});

const integrationsSchema = z.object({
  sms: z.object({
    provider: z.string(),
    connected: z.boolean(),
    sender_id: text,
    credits: z
      .object({
        allowance: z.number(),
        used: z.number(),
        left: z.number(),
        since: z.string(),
        until: z.string(),
      })
      .nullable(),
    sent_this_month: z.number(),
    test_phone: text,
  }),
  email: z.object({
    provider: z.string(),
    connected: z.boolean(),
    from_name: text,
    from_address: text,
    reply_to: text,
  }),
  payments: paymentsSchema,
  sign_in: z.array(z.object({ key: z.string(), name: z.string(), available: z.boolean() })),
});

export type Integrations = z.infer<typeof integrationsSchema>;

export function useIntegrations() {
  return useQuery({
    queryKey: extrasKeys.integrations,
    queryFn: ({ signal }) =>
      api.get(`${SETTINGS}/integrations/`, { schema: integrationsSchema, signal }),
  });
}

export function useTestSms() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (phone: string) =>
      api.post(
        `${SETTINGS}/integrations/test-sms/`,
        { phone },
        { schema: z.object({ sent_to: z.string() }) },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: extrasKeys.integrations });
      void client.invalidateQueries({ queryKey: extrasKeys.audit });
    },
  });
}

// --- Where parents' online payments settle ------------------------------------------------------

export type SettlementKind = "mobile_money" | "ghipss";

export function usePaymentBanks(kind: SettlementKind, enabled = true) {
  return useQuery({
    queryKey: [...extrasKeys.integrations, "banks", kind] as const,
    queryFn: async ({ signal }) =>
      (
        await api.get(`${SETTINGS}/integrations/payments/banks/`, {
          query: { type: kind },
          schema: z.object({ results: z.array(z.object({ code: z.string(), name: z.string() })) }),
          signal,
        })
      ).results,
    enabled,
    staleTime: 60 * 60_000,
  });
}

export interface SettlementInput {
  kind: SettlementKind;
  bank_code: string;
  account_number: string;
  business_name: string;
  password: string;
}

const settlementResultSchema = z.object({
  enabled: z.boolean(),
  settlement: settlementSchema.nullable(),
});

export function useSaveSettlement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SettlementInput) =>
      api.put(`${SETTINGS}/integrations/payments/`, input, { schema: settlementResultSchema }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: extrasKeys.integrations });
      void client.invalidateQueries({ queryKey: extrasKeys.audit });
    },
  });
}

export function useTurnOffOnline() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.delete(`${SETTINGS}/integrations/payments/`, { schema: settlementResultSchema }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: extrasKeys.integrations });
      void client.invalidateQueries({ queryKey: extrasKeys.audit });
    },
  });
}
