"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Promote students (05/08): backend apps/people/yearend_views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

const countsSchema = z.object({
  promoted: z.number(),
  repeating: z.number(),
  graduating: z.number(),
  leaving: z.number(),
  total: z.number(),
});

export type PromotionCounts = z.infer<typeof countsSchema>;

export const runSchema = z.object({
  id: z.string(),
  status: z.string(),
  status_label: text,
  from_year: z.string(),
  to_year: z.string(),
  counts: countsSchema.partial().nullish(),
  error: text,
  created_at: text,
  finished_at: text,
  can_undo: z.boolean(),
  undo_blocked_because: text,
});

export type PromotionRun = z.infer<typeof runSchema>;

const rowSchema = z.object({
  class: ref,
  students: z.number(),
  promote_to: z.string().nullable(),
  promoted: z.number(),
  repeating: z.number(),
  graduating: z.number(),
  leaving: z.number(),
});

export type PlanRow = z.infer<typeof rowSchema>;

export const previewSchema = z.object({
  from_year: ref,
  to_year: ref.nullable(),
  rules: z.record(z.string(), z.string()),
  rule: z.string(),
  ready: z.boolean(),
  not_ready_because: text,
  classes: z.array(rowSchema),
  class_options: z.array(ref.extend({ level: text })),
  summary: countsSchema,
  problems: z.array(z.string()),
  run: runSchema.nullable(),
});

export type PromotionPreview = z.infer<typeof previewSchema>;

const markSchema = z.object({
  student: z.object({ id: z.string(), full_name: z.string(), admission_number: text }),
  outcome: z.string(),
  outcome_label: text,
  note: text,
});

export type PromotionMark = z.infer<typeof markSchema>;

const yearSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  starts_on: z.string(),
});

export const promotionKeys = {
  all: ["school", "promotion"] as const,
  preview: (query: Record<string, string | undefined>) =>
    ["school", "promotion", "preview", query] as const,
  marks: (year: string) => ["school", "promotion", "marks", year] as const,
  run: (id: string) => ["school", "promotion", "run", id] as const,
  years: ["school", "promotion", "years"] as const,
};

export function usePromotionPreview(query: Record<string, string | undefined>) {
  return useQuery({
    queryKey: promotionKeys.preview(query),
    queryFn: ({ signal }) =>
      api.get("v1/students/promotion/", { query, schema: previewSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Academic years for the From / To lists (needs Academic setup → view). */
export function useYears(enabled: boolean) {
  return useQuery({
    queryKey: promotionKeys.years,
    queryFn: ({ signal }) =>
      api.get("v1/academics/years/", { schema: z.array(yearSchema), signal }),
    enabled,
  });
}

export function useMarks(year: string) {
  return useQuery({
    queryKey: promotionKeys.marks(year),
    queryFn: ({ signal }) =>
      api.get("v1/students/promotion/marks/", {
        query: { year },
        schema: z.array(markSchema),
        signal,
      }),
    enabled: year !== "",
  });
}

export function useSetMark() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { student: string; year: string; outcome: string | null; note?: string }) =>
      api.put("v1/students/promotion/marks/", body),
    onSuccess: () => void client.invalidateQueries({ queryKey: promotionKeys.all }),
  });
}

function useAfterRun() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: promotionKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "students"] });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

/** A promotion, checked every 2 seconds while it runs. */
export function usePromotionRun(id: string) {
  const after = useAfterRun();
  const client = useQueryClient();
  return useQuery({
    queryKey: promotionKeys.run(id),
    queryFn: async ({ signal }) => {
      const before = client.getQueryData<PromotionRun>(promotionKeys.run(id));
      const run = await api.get(`v1/students/promotion/${id}/`, { schema: runSchema, signal });
      if (before?.status === "running" && run.status !== "running") after();
      return run;
    },
    enabled: id !== "",
    refetchInterval: (query) => (query.state.data?.status === "running" ? 2000 : false),
  });
}

export function useStartPromotion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/students/promotion/", body, { schema: runSchema }),
    onSuccess: (run) => client.setQueryData(promotionKeys.run(run.id), run),
  });
}

export function useUndoPromotion() {
  const after = useAfterRun();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/students/promotion/${id}/undo/`, {}, { schema: runSchema }),
    onSuccess: after,
  });
}
