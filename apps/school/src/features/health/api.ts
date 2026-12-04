"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Health: backend apps/health/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const student = z.object({
  id: z.string(),
  full_name: z.string(),
  admission_number: text,
  class_name: text,
});

export const visitSchema = z.object({
  id: z.string(),
  student,
  visited_at: z.string(),
  complaint: text,
  temperature: z.string().nullable(),
  /** Null for people who don't record visits (class teachers, parents). */
  treatment: z.string().nullable(),
  medication: z.string().nullable(),
  notes: z.string().nullable(),
  outcome: z.string(),
  outcome_label: text,
  referred_to: text,
  guardian_contacted: z.boolean(),
  recorded_by: z.string().nullable(),
  shared_with_parents: z.boolean(),
  parents_told_at: z.string().nullable(),
  can_change: z.boolean(),
});

export type Visit = z.infer<typeof visitSchema>;

const listSchema = paginated(visitSchema).extend({
  summary: z.object({ today: z.number(), sent_home_or_referred: z.number(), total: z.number() }),
  can_record: z.boolean(),
});

const alertsSchema = z.object({
  count: z.number(),
  results: z.array(
    z.object({
      student,
      blood_group: text,
      allergies: text,
      conditions: text,
      emergency_phone: text,
    }),
  ),
});

export interface VisitQuery {
  student?: string;
  outcome?: string;
  start?: string;
  end?: string;
  q?: string;
  page?: string;
}

export const healthKeys = {
  all: ["school", "health"] as const,
  visits: (query: VisitQuery) => ["school", "health", "visits", query] as const,
  visit: (id: string) => ["school", "health", "visit", id] as const,
  alerts: (classId: string) => ["school", "health", "alerts", classId] as const,
};

export function useVisits(query: VisitQuery) {
  return useQuery({
    queryKey: healthKeys.visits(query),
    queryFn: ({ signal }) =>
      api.get("v1/health/visits/", { query: { ...query }, schema: listSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useVisit(id: string) {
  return useQuery({
    queryKey: healthKeys.visit(id),
    queryFn: ({ signal }) => api.get(`v1/health/visits/${id}/`, { schema: visitSchema, signal }),
    retry: false,
  });
}

export function useHealthAlerts(classId: string, enabled: boolean) {
  return useQuery({
    queryKey: healthKeys.alerts(classId),
    queryFn: ({ signal }) =>
      api.get("v1/health/alerts/", {
        query: { class: classId || undefined },
        schema: alertsSchema,
        signal,
      }),
    enabled,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: healthKeys.all });
}

export function useSaveVisit() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/health/visits/${id}/`, body, { schema: visitSchema })
        : api.post("v1/health/visits/", body, { schema: visitSchema }),
    onSuccess: after,
  });
}

export function useDeleteVisit() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/health/visits/${id}/`),
    onSuccess: after,
  });
}
