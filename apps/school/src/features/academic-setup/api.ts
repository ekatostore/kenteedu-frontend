"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { meQueryKey } from "@/features/auth/session";
import { yearSchema } from "@/features/setup/api";
import { api } from "@/lib/api";

/** Academic setup (06/01, 06/15): backend apps/academics/views.py. */

const ACADEMICS = "v1/academics";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const personSchema = z.object({ id: z.string(), full_name: z.string(), initials: text });

export type Person = z.infer<typeof personSchema>;

export const bandSchema = z.object({
  grade: z.string(),
  low: z.number(),
  high: z.number(),
  interpretation: text,
  remark: text,
});

export type Band = z.infer<typeof bandSchema>;

export const scaleSchema = z.object({
  id: z.string(),
  name: z.string(),
  template: text,
  class_score_weight: z.number(),
  exam_weight: z.number(),
  rounding: z.string(),
  rounding_label: text,
  is_default: z.boolean(),
  bands: z.array(bandSchema),
  levels: z.array(z.object({ id: z.string(), name: z.string() })),
});

export type Scale = z.infer<typeof scaleSchema>;

const presetsSchema = z.object({
  presets: z.array(
    z.object({
      template: z.string(),
      name: z.string(),
      class_score_weight: z.number(),
      exam_weight: z.number(),
      bands: z.array(bandSchema),
    }),
  ),
  rounding: z.array(z.object({ key: z.string(), label: z.string() })),
});

export type Presets = z.infer<typeof presetsSchema>;

const departmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  head: personSchema.nullable(),
  teachers: z.number(),
  subjects: z.number(),
});

export type Department = z.infer<typeof departmentSchema>;

const staffOptionSchema = personSchema.extend({ role: text, status: text });

export type StaffOption = z.infer<typeof staffOptionSchema>;

export const academicKeys = {
  all: ["school", "academics"] as const,
  years: ["school", "academics", "years"] as const,
  scales: ["school", "academics", "scales"] as const,
  presets: ["school", "academics", "presets"] as const,
  departments: ["school", "academics", "departments"] as const,
  staff: ["school", "academics", "staff-options"] as const,
};

export function useYears() {
  return useQuery({
    queryKey: academicKeys.years,
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/years/`, { schema: z.array(yearSchema), signal }),
  });
}

/** Years change the header's calendar and everything filed under a term. */
function useAfterYear() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: academicKeys.years });
    void client.invalidateQueries({ queryKey: meQueryKey });
    void client.invalidateQueries({ queryKey: ["school", "setup"] });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

export function useSaveYear() {
  const after = useAfterYear();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string } & Record<string, unknown>) =>
      id
        ? api.put(`${ACADEMICS}/years/${id}/`, body, { schema: yearSchema })
        : api.post(`${ACADEMICS}/years/`, body, { schema: yearSchema }),
    onSuccess: after,
  });
}

export function useScales() {
  return useQuery({
    queryKey: academicKeys.scales,
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/grading/scales/`, { schema: z.array(scaleSchema), signal }),
  });
}

export function usePresets() {
  return useQuery({
    queryKey: academicKeys.presets,
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/grading/presets/`, { schema: presetsSchema, signal }),
    staleTime: Infinity,
  });
}

function useAfterScale() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: academicKeys.scales });
    void client.invalidateQueries({ queryKey: ["school", "classes"] });
    void client.invalidateQueries({ queryKey: ["school", "setup"] });
  };
}

export function useSaveScale() {
  const after = useAfterScale();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string } & Record<string, unknown>) =>
      id
        ? api.put(`${ACADEMICS}/grading/scales/${id}/`, body, { schema: scaleSchema })
        : api.post(`${ACADEMICS}/grading/scales/`, body, { schema: scaleSchema }),
    onSuccess: after,
  });
}

export function useDeleteScale() {
  const after = useAfterScale();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/grading/scales/${id}/`),
    onSuccess: after,
  });
}

export function useDepartments(enabled = true) {
  return useQuery({
    queryKey: academicKeys.departments,
    enabled,
    queryFn: async ({ signal }) =>
      await api.get(`${ACADEMICS}/departments/`, {
        schema: z.object({ results: z.array(departmentSchema), suggestions: z.array(z.string()) }),
        signal,
      }),
  });
}

function useAfterDepartment() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: academicKeys.departments });
    // The staff pages' department filter and form.
    void client.invalidateQueries({ queryKey: ["school", "staff"] });
    void client.invalidateQueries({ queryKey: ["school", "setup"] });
  };
}

export function useSaveDepartment() {
  const after = useAfterDepartment();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string; name: string; head: string | null }) =>
      id
        ? api.patch(`${ACADEMICS}/departments/${id}/`, body, { schema: departmentSchema })
        : api.post(`${ACADEMICS}/departments/`, body, { schema: departmentSchema }),
    onSuccess: after,
  });
}

export function useDeleteDepartment() {
  const after = useAfterDepartment();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/departments/${id}/`),
    onSuccess: after,
  });
}

/** Staff who can lead a class or a department (needs classes → view). */
export function useStaffOptions(enabled = true) {
  return useQuery({
    queryKey: academicKeys.staff,
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/staff-options/`, { schema: z.array(staffOptionSchema), signal }),
    enabled,
    staleTime: 60_000,
  });
}

// --- close term (06/12) -------------------------------------------------------------------------

const termRefSchema = z.object({
  id: z.string(),
  name: z.string(),
  year: text,
  starts_on: z.string(),
  ends_on: z.string(),
  closed_at: text,
});

export type TermRef = z.infer<typeof termRefSchema>;

const checkSchema = z.object({
  key: z.string(),
  label: z.string(),
  detail: text,
  state: z.string(),
  action: z.object({ label: z.string(), link: z.string() }).nullable(),
});

export type CloseCheck = z.infer<typeof checkSchema>;

const closeScreenSchema = z.object({
  term: termRefSchema,
  checks: z.array(checkSchema),
  next_term: termRefSchema.nullable(),
  is_last_term: z.boolean(),
});

export type CloseScreen = z.infer<typeof closeScreenSchema>;

const closedSchema = z.object({
  term: termRefSchema,
  next_term: termRefSchema.nullable(),
  new_year: z.object({ id: z.string(), name: z.string() }).nullable(),
  timetables_copied: z.number(),
  teacher_assignments_cleared: z.number(),
  closed_with_warnings: z.array(z.string()),
});

export type Closed = z.infer<typeof closedSchema>;

export function useCloseScreen(termId: string, enabled = true) {
  return useQuery({
    queryKey: ["school", "academics", "close", termId] as const,
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/terms/${termId}/close/`, { schema: closeScreenSchema, signal }),
    enabled: enabled && termId !== "",
    retry: false,
  });
}

/** Closing changes the calendar, locks registers and results, and can start a new year. */
function useAfterClosing() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["school"] });
  };
}

export function useCloseTerm() {
  const after = useAfterClosing();
  return useMutation({
    mutationFn: ({ term, body }: { term: string; body: Record<string, unknown> }) =>
      api.post(`${ACADEMICS}/terms/${term}/close/`, body, { schema: closedSchema }),
    onSuccess: after,
  });
}

export function useReopenTerm() {
  const after = useAfterClosing();
  return useMutation({
    mutationFn: (term: string) =>
      api.post(`${ACADEMICS}/terms/${term}/reopen/`, undefined, { schema: termRefSchema }),
    onSuccess: after,
  });
}
