"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { personSchema } from "@/features/academic-setup/api";
import { api } from "@/lib/api";

/** Grade levels & classes (06/02, 06/09, 06/10): backend apps/academics/views.py. */

const ACADEMICS = "v1/academics";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

const levelSchema = z.object({
  id: z.string(),
  name: z.string(),
  stage: text,
  group: z.string(),
  group_label: text,
  position: z.number(),
  default_capacity: z.number(),
  grading_scale: ref.nullable(),
  classes: z.array(
    z.object({
      id: z.string(),
      section: z.string(),
      name: z.string(),
      room: text,
      capacity: z.number(),
      class_teacher: personSchema.nullable(),
    }),
  ),
});

export type Level = z.infer<typeof levelSchema>;

const summarySchema = z.object({
  grade_levels: z.number(),
  classes: z.number(),
  capacity: z.number(),
  departments: z.number(),
  sentence: z.string(),
});

const levelsSchema = z.object({
  levels: z.array(levelSchema),
  summary: summarySchema,
  groups: z.array(z.object({ key: z.string(), label: z.string() })),
});

export type Levels = z.infer<typeof levelsSchema>;

export const classSchema = z.object({
  id: z.string(),
  name: z.string(),
  section: z.string(),
  level: ref,
  room: text,
  capacity: z.number(),
  enrolled: z.number(),
  class_teacher: personSchema.nullable(),
  // Multi-Campus: the class's campus (none while the school has one site).
  campus: z.object({ id: z.string(), name: z.string(), code: text }).nullish(),
  // "My classes" (teachers only): their part in each class.
  mine: z.object({ class_teacher: z.boolean(), subjects: z.array(z.string()) }).optional(),
  // One class's page only: what this person may do there. Attendance and every subject's
  // results are the class teacher's (and whole-school staff's); a subject teacher sees the
  // class list, profiles and their own subjects.
  access: z
    .object({
      class_teacher: z.boolean(),
      subjects_taught: z.array(z.string()),
      attendance: z.boolean(),
      results: z.boolean(),
    })
    .optional(),
});

export type SchoolClass = z.infer<typeof classSchema>;

const classesSchema = z.object({ summary: summarySchema, results: z.array(classSchema) });

const assignmentSchema = z.object({
  id: z.number(),
  school_class: ref,
  subject: z.object({ id: z.string(), name: z.string(), code: text }),
  teacher: z
    .object({ id: z.string(), full_name: z.string(), initials: text, status: text })
    .nullable(),
  periods_per_week: z.number(),
});

export type Assignment = z.infer<typeof assignmentSchema>;

export const classKeys = {
  all: ["school", "classes"] as const,
  levels: ["school", "classes", "levels"] as const,
  list: (query: Record<string, string | undefined>) =>
    ["school", "classes", "list", query] as const,
  one: (id: string) => ["school", "classes", "one", id] as const,
  assignments: (id: string) => ["school", "classes", "assignments", id] as const,
};

export function useLevels(enabled = true) {
  return useQuery({
    queryKey: classKeys.levels,
    queryFn: ({ signal }) => api.get(`${ACADEMICS}/levels/`, { schema: levelsSchema, signal }),
    enabled,
  });
}

export function useClasses(query: { group?: string; q?: string }, enabled = true) {
  return useQuery({
    enabled,
    queryKey: classKeys.list(query),
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/classes/`, { query, schema: classesSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useClass(id: string) {
  return useQuery({
    queryKey: classKeys.one(id),
    queryFn: ({ signal }) =>
      api.get(`${ACADEMICS}/classes/${id}/`, { schema: classSchema, signal }),
    retry: false,
  });
}

/** The class's subjects and who teaches them (needs subjects → view). */
export function useClassAssignments(id: string, enabled: boolean) {
  return useQuery({
    queryKey: classKeys.assignments(id),
    queryFn: ({ signal }) =>
      api.get("v1/subjects/assignments/", {
        query: { class: id },
        schema: z.object({ results: z.array(assignmentSchema) }),
        signal,
      }),
    enabled,
  });
}

/** Classes feed the students' class lists, the setup wizard and the dashboards too. */
function useAfterClasses() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: classKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "students", "classes"] });
    void client.invalidateQueries({ queryKey: ["school", "setup"] });
    void client.invalidateQueries({ queryKey: ["school", "academics", "scales"] });
  };
}

export interface LevelBody {
  name: string;
  group: string;
  default_capacity: number;
  sections?: string[];
  apply_capacity_to_classes?: boolean;
}

export function useSaveLevel() {
  const after = useAfterClasses();
  return useMutation({
    mutationFn: ({ id, ...body }: LevelBody & { id?: string }) =>
      id ? api.patch(`${ACADEMICS}/levels/${id}/`, body) : api.post(`${ACADEMICS}/levels/`, body),
    onSuccess: after,
  });
}

export function useDeleteLevel() {
  const after = useAfterClasses();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/levels/${id}/`),
    onSuccess: after,
  });
}

export interface ClassBody {
  level?: string;
  section: string;
  room: string;
  capacity: number;
  class_teacher: string | null;
  copy_from?: string | null;
  campus?: string | null;
}

export function useSaveClass() {
  const after = useAfterClasses();
  return useMutation({
    mutationFn: ({ id, ...body }: ClassBody & { id?: string }) =>
      id
        ? api.patch(`${ACADEMICS}/classes/${id}/`, body, { schema: classSchema })
        : api.post(`${ACADEMICS}/classes/`, body, { schema: classSchema }),
    onSuccess: after,
  });
}

export function useDeleteClass() {
  const after = useAfterClasses();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${ACADEMICS}/classes/${id}/`),
    onSuccess: after,
  });
}
