"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Timetable (06/04): backend apps/timetable/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

const periodSchema = z.object({
  id: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  kind: z.string(),
  label: text,
});

export type Period = z.infer<typeof periodSchema>;

const daySchema = z.object({
  days: z.array(z.object({ day: z.number(), name: z.string() })),
  periods: z.array(periodSchema),
  kinds: z.array(z.object({ key: z.string(), label: z.string() })),
});

export type SchoolDay = z.infer<typeof daySchema>;

const lessonSchema = z.object({
  id: z.number(),
  day: z.number(),
  period: z.string(),
  starts_at: text,
  ends_at: text,
  assignment: z.number(),
  subject: z.object({ id: z.string(), name: z.string(), code: text }),
  teacher: z
    .object({ id: z.string(), full_name: z.string(), last_name: text, status: text })
    .nullable(),
  room: text,
  school_class: ref.optional(),
});

export type Lesson = z.infer<typeof lessonSchema>;

const timetableSchema = z.object({
  id: z.string(),
  version: z.number(),
  status: z.string(),
  status_label: text,
  updated_at: text,
  published_at: text,
});

const problemsSchema = z.object({
  conflicts: z.array(
    z.object({
      lesson: z.number(),
      day: z.number(),
      period: z.string(),
      kind: z.string(),
      message: z.string(),
    }),
  ),
  unscheduled: z.array(
    z.object({
      assignment: z.number(),
      subject: z.string(),
      code: text,
      teacher: z.string().nullable(),
      count: z.number(),
    }),
  ),
});

export type Problems = z.infer<typeof problemsSchema>;

export const gridSchema = daySchema.extend({
  school_class: z.object({ id: z.string(), name: z.string(), room: text }),
  term: z.object({ id: z.string(), name: z.string(), year: text }),
  timetable: timetableSchema.nullable(),
  lessons: z.array(lessonSchema),
  can_edit: z.boolean(),
  problems: problemsSchema.optional(),
  auto_fill: z.object({ placed: z.number(), left: z.number() }).optional(),
});

export type ClassWeek = z.infer<typeof gridSchema>;

const overviewSchema = z.object({
  term: ref,
  results: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      published_version: z.number().nullable(),
      draft_version: z.number().nullable(),
    }),
  ),
});

export type Overview = z.infer<typeof overviewSchema>;

const teacherWeekSchema = daySchema.extend({
  teacher: z.object({ id: z.string(), full_name: z.string() }),
  term: ref,
  lessons: z.array(lessonSchema),
  periods_per_week: z.number(),
});

export type TeacherWeek = z.infer<typeof teacherWeekSchema>;

export const timetableKeys = {
  all: ["school", "timetable"] as const,
  overview: ["school", "timetable", "overview"] as const,
  week: (classId: string, version: "current" | "published") =>
    ["school", "timetable", "class", classId, version] as const,
  teacher: (staffId: string, drafts: boolean) =>
    ["school", "timetable", "teacher", staffId, drafts] as const,
  day: ["school", "timetable", "school-day"] as const,
};

export function useOverview() {
  return useQuery({
    queryKey: timetableKeys.overview,
    queryFn: ({ signal }) => api.get("v1/timetable/overview/", { schema: overviewSchema, signal }),
  });
}

/** A class's week: the draft being edited ("current", editors) or the published one. */
export function useClassWeek(classId: string, version: "current" | "published") {
  return useQuery({
    queryKey: timetableKeys.week(classId, version),
    queryFn: ({ signal }) =>
      api.get(`v1/timetable/classes/${classId}/`, {
        query: version === "current" ? { version } : undefined,
        schema: gridSchema,
        signal,
      }),
    enabled: classId !== "",
    retry: false,
  });
}

export function useTeacherWeek(staffId: string, drafts: boolean) {
  return useQuery({
    queryKey: timetableKeys.teacher(staffId, drafts),
    queryFn: ({ signal }) =>
      api.get(`v1/timetable/teachers/${staffId}/`, {
        query: drafts ? { version: "current" } : undefined,
        schema: teacherWeekSchema,
        signal,
      }),
    enabled: staffId !== "",
    retry: false,
  });
}

export type BuilderAction =
  | { kind: "edit" }
  | { kind: "place"; assignment: number; day: number; period: string }
  | { kind: "move"; lesson: number; day: number; period: string }
  | { kind: "remove"; lesson: number }
  | { kind: "auto-fill" }
  | { kind: "clear" }
  | { kind: "publish" }
  | { kind: "discard" };

function send(classId: string, action: BuilderAction) {
  const base = `v1/timetable/classes/${classId}`;
  switch (action.kind) {
    case "place":
      return api.post(
        `${base}/lessons/`,
        { assignment: action.assignment, day: action.day, period: action.period },
        { schema: gridSchema },
      );
    case "move":
      return api.patch(
        `v1/timetable/lessons/${action.lesson}/`,
        { day: action.day, period: action.period },
        { schema: gridSchema },
      );
    case "remove":
      return api.delete(`v1/timetable/lessons/${action.lesson}/`, { schema: gridSchema });
    default:
      return api.post(`${base}/${action.kind}/`, {}, { schema: gridSchema });
  }
}

/** Every builder action answers with the class's week, which replaces what's on screen. */
export function useBuilder(classId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (action: BuilderAction) => send(classId, action),
    onSuccess: (week, action) => {
      client.setQueryData(timetableKeys.week(classId, "current"), week);
      void client.invalidateQueries({ queryKey: timetableKeys.overview });
      void client.invalidateQueries({ queryKey: ["school", "timetable", "teacher"] });
      if (action.kind === "publish") {
        void client.invalidateQueries({ queryKey: timetableKeys.week(classId, "published") });
        void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
      }
    },
  });
}

export function useSchoolDay() {
  return useQuery({
    queryKey: timetableKeys.day,
    queryFn: ({ signal }) => api.get("v1/timetable/school-day/", { schema: daySchema, signal }),
  });
}

export function useSaveSchoolDay() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      days: number[];
      periods: {
        id?: string | null;
        starts_at: string;
        ends_at: string;
        kind: string;
        label: string;
      }[];
      confirm: boolean;
    }) => api.put("v1/timetable/school-day/", body, { schema: daySchema }),
    onSuccess: (saved) => {
      client.setQueryData(timetableKeys.day, saved);
      void client.invalidateQueries({ queryKey: timetableKeys.all });
      void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
    },
  });
}
