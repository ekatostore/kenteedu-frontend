"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Discipline: backend apps/discipline/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

export const typeSchema = z.object({
  id: z.string(),
  name: z.string(),
  severity: z.string(),
  active: z.boolean(),
  position: z.number(),
});

export type IncidentType = z.infer<typeof typeSchema>;

const optionsSchema = z.object({
  types: z.array(typeSchema),
  actions: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      allowed: z.boolean(),
      always_shared: z.boolean(),
    }),
  ),
  manages: z.boolean(),
  can_record: z.boolean(),
});

export type DisciplineOptions = z.infer<typeof optionsSchema>;

export const incidentSchema = z.object({
  id: z.string(),
  student: z.object({
    id: z.string(),
    full_name: z.string(),
    admission_number: text,
    class_name: text,
  }),
  incident_type: ref.extend({ severity: z.string() }),
  occurred_on: z.string(),
  occurred_at: z.string().nullable(),
  location: text,
  description: text,
  action: z.string(),
  action_label: text,
  action_notes: text,
  suspended_from: z.string().nullable(),
  suspended_until: z.string().nullable(),
  status: z.string(),
  follow_up: text,
  reported_by: z.string().nullable(),
  shared_with_parents: z.boolean(),
  parents_told_at: z.string().nullable(),
  term: ref.nullable(),
  can_change: z.boolean(),
});

export type Incident = z.infer<typeof incidentSchema>;

const listSchema = paginated(incidentSchema).extend({
  summary: z.object({
    total: z.number(),
    open: z.number(),
    suspensions: z.number(),
    serious: z.number(),
    students: z.number(),
    by_type: z.array(z.object({ name: z.string(), count: z.number() })),
  }),
});

export interface IncidentQuery {
  term?: string;
  student?: string;
  class?: string;
  type?: string;
  status?: string;
  action?: string;
  q?: string;
  page?: string;
}

export const disciplineKeys = {
  all: ["school", "discipline"] as const,
  options: ["school", "discipline", "options"] as const,
  list: (query: IncidentQuery) => ["school", "discipline", "list", query] as const,
  one: (id: string) => ["school", "discipline", "one", id] as const,
};

export function useDisciplineOptions() {
  return useQuery({
    queryKey: disciplineKeys.options,
    queryFn: ({ signal }) => api.get("v1/discipline/options/", { schema: optionsSchema, signal }),
    staleTime: 60_000,
  });
}

export function useIncidents(query: IncidentQuery, enabled = true) {
  return useQuery({
    queryKey: disciplineKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/discipline/", { query: { ...query }, schema: listSchema, signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useIncident(id: string) {
  return useQuery({
    queryKey: disciplineKeys.one(id),
    queryFn: ({ signal }) => api.get(`v1/discipline/${id}/`, { schema: incidentSchema, signal }),
    retry: false,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: disciplineKeys.all });
}

export function useRecordIncident() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/discipline/", body, {
        schema: z.object({ results: z.array(incidentSchema) }),
      }),
    onSuccess: after,
  });
}

export function useUpdateIncident(id: string) {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.patch(`v1/discipline/${id}/`, body, { schema: incidentSchema }),
    onSuccess: after,
  });
}

export function useDeleteIncident() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/discipline/${id}/`),
    onSuccess: after,
  });
}

export function useSaveType() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/discipline/types/${id}/`, body, { schema: typeSchema })
        : api.post("v1/discipline/types/", body, { schema: typeSchema }),
    onSuccess: after,
  });
}

export function useDeleteType() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) =>
      api.delete(`v1/discipline/types/${id}/`, { schema: z.object({ outcome: z.string() }) }),
    onSuccess: after,
  });
}
