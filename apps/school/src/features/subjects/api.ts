"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Subjects & assignments (06/03, 06/11): backend apps/people/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

export const subjectSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  department: ref.nullable(),
  kind: z.string(),
  periods_per_week: z.number(),
  levels: z.array(ref),
  classes: z.number().default(0),
  unassigned: z.number().default(0),
});

export type Subject = z.infer<typeof subjectSchema>;

const catalogueSchema = z.object({
  results: z.array(subjectSchema),
  templates: z.array(z.object({ key: z.string(), label: z.string() })),
});

export const assignmentSchema = z.object({
  id: z.number(),
  school_class: ref,
  subject: z.object({ id: z.string(), name: z.string(), code: text }),
  teacher: z
    .object({ id: z.string(), full_name: z.string(), initials: text, status: text })
    .nullable(),
  periods_per_week: z.number(),
});

export type Assignment = z.infer<typeof assignmentSchema>;

const assignmentsSchema = z.object({
  results: z.array(assignmentSchema),
  attention: z.array(z.object({ assignment: z.number(), kind: z.string(), message: z.string() })),
});

export type Assignments = z.infer<typeof assignmentsSchema>;

const teacherSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  status: text,
  load: z.number().default(0),
});

export type TeacherOption = z.infer<typeof teacherSchema>;

export const subjectKeys = {
  all: ["school", "subjects"] as const,
  catalogue: ["school", "subjects", "catalogue"] as const,
  assignments: (classId: string) => ["school", "subjects", "assignments", classId] as const,
  teachers: ["school", "subjects", "teachers"] as const,
};

export function useSubjects(enabled = true) {
  return useQuery({
    queryKey: subjectKeys.catalogue,
    queryFn: ({ signal }) => api.get("v1/subjects/", { schema: catalogueSchema, signal }),
    enabled,
  });
}

export function useAssignments(classId: string) {
  return useQuery({
    queryKey: subjectKeys.assignments(classId),
    queryFn: ({ signal }) =>
      api.get("v1/subjects/assignments/", {
        query: { class: classId },
        schema: assignmentsSchema,
        signal,
      }),
    enabled: classId !== "",
  });
}

/** Teaching staff (not former), with how many periods they already teach. */
export function useTeacherOptions(enabled = true) {
  return useQuery({
    queryKey: subjectKeys.teachers,
    queryFn: async ({ signal }) =>
      (
        await api.get("v1/subjects/teachers/", {
          schema: z.object({ results: z.array(teacherSchema) }),
          signal,
        })
      ).results,
    enabled,
  });
}

/** Subjects and assignments show on class pages, staff profiles and the timetable too. */
function useAfterSubjects() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: subjectKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "classes"] });
    void client.invalidateQueries({ queryKey: ["school", "staff"] });
    void client.invalidateQueries({ queryKey: ["school", "timetable"] });
    void client.invalidateQueries({ queryKey: ["school", "academics", "departments"] });
  };
}

export function useSaveSubject() {
  const after = useAfterSubjects();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string } & Record<string, unknown>) =>
      id
        ? api.patch(`v1/subjects/${id}/`, body, { schema: subjectSchema })
        : api.post("v1/subjects/", body, { schema: subjectSchema }),
    onSuccess: after,
  });
}

export function useDeleteSubject() {
  const after = useAfterSubjects();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/subjects/${id}/`),
    onSuccess: after,
  });
}

export function useApplySubjectTemplate() {
  const after = useAfterSubjects();
  return useMutation({
    mutationFn: (key: string) =>
      api.post(
        "v1/subjects/template/",
        { key },
        { schema: z.object({ added: z.number() }).passthrough() },
      ),
    onSuccess: after,
  });
}

export function useSaveAssignments() {
  const after = useAfterSubjects();
  return useMutation({
    mutationFn: (rows: { id: number; teacher: string | null; periods_per_week: number }[]) =>
      api.put("v1/subjects/assignments/", rows, { schema: z.object({ saved: z.number() }) }),
    onSuccess: after,
  });
}
