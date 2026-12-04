"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

import { auditQuery, type AuditFilters } from "./filters";

export const PAGE_SIZE = 25;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const eventSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  occurred_at: z.string(),
  who: z.string(),
  action: z.string(),
  action_label: z.string(),
  category: text,
  target_type: text,
  target_label: text,
  summary: text,
  ip: text,
});

export type AuditEvent = z.infer<typeof eventSchema>;

const categorySchema = z.object({ key: z.string(), label: z.string() });

export type Category = z.infer<typeof categorySchema>;

const auditLogSchema = paginated(eventSchema).extend({
  categories: z.array(categorySchema).default([]),
});

export const auditKeys = {
  all: ["console", "audit-log"] as const,
  list: (filters: AuditFilters) => ["console", "audit-log", filters] as const,
};

export function useAuditLog(filters: AuditFilters) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/audit-log/`, {
        query: { ...auditQuery(filters), page: filters.page, page_size: PAGE_SIZE },
        schema: auditLogSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export const exportPath = `${CONSOLE}/audit-log/export/`;
