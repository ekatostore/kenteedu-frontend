"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/**
 * GET dashboard/ (backend apps/dashboards/services.py): one answer per role, picked by the
 * API (admin, teacher, parent or student). A widget the role can't see, or whose module is
 * off, is left out rather than sent empty.
 */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

/** Decimals may arrive as numbers or strings. */
const num = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const money = z.union([z.string(), z.number()]).transform(String);

const termSchema = z.object({ id: z.string(), name: z.string(), year: text }).nullable();

export const calendarItemSchema = z.object({
  kind: z.string(),
  id: z.string(),
  title: z.string(),
  date: z.string(),
  ends_on: z.string().nullable().optional(),
  time: z.string().nullable().optional(),
  location: text,
  detail: text,
  audience: text,
});

export type CalendarItem = z.infer<typeof calendarItemSchema>;

const announcementSchema = z.object({
  id: z.string(),
  title: z.string(),
  by: text,
  sent_at: z.string().nullable(),
});

export type AnnouncementItem = z.infer<typeof announcementSchema>;

const classRef = z.object({ id: z.string(), name: z.string() });

const resultsSchema = z.object({
  term: z.object({ id: z.string(), name: z.string(), year: text }),
  average: num,
  position: z.string().nullable(),
  subjects: z.array(
    z.object({
      subject: z.string(),
      class_score: num,
      exam: num,
      total: num,
      grade: text,
    }),
  ),
  weights: z.object({ class: z.number(), exam: z.number() }),
});

export type Results = z.infer<typeof resultsSchema>;

const attendanceSchema = z.object({ rate: num, days_absent: num }).nullable();

/** A tile for an optional module (apps/dashboards/operations.py). */
export const operationSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.union([z.number(), z.string()]),
  detail: text,
  tone: z.enum(["ok", "attention", "alert"]).catch("ok"),
  link: text,
});

export type Operation = z.infer<typeof operationSchema>;

const adminSchema = z.object({
  kind: z.literal("admin"),
  date: z.string(),
  term: termSchema,
  greeting: z.string(),
  summary: text,
  core_modules_only: z.boolean().default(false),
  // Multi-Campus: which campus the figures are for (none: the whole school).
  campus: z.string().nullish(),
  actions: z.array(z.string()),
  widgets: z.object({
    students: z.object({ count: z.number(), new_this_term: z.number() }),
    present_today: z.object({
      rate: num,
      present: z.number(),
      absent: z.number(),
      late: z.number(),
      marked: z.number(),
    }),
    staff: z.object({ count: z.number(), on_leave: z.number() }),
    attendance_by_stage: z.array(z.object({ stage: z.string(), rate: num })).optional(),
    fees: z
      .object({
        collected: money,
        expected: money,
        rate: num,
        paid_in_full: z.number(),
        part_paid: z.number(),
        not_paid: z.number(),
      })
      .optional(),
    classes: z.object({ count: z.number(), grade_levels: z.number() }).optional(),
    recent_admissions: z
      .array(
        z.object({
          id: z.string(),
          full_name: z.string(),
          admission_number: text,
          class_name: text,
          guardian: text,
          status: z.string(),
          status_label: text,
          admitted_on: z.string().nullable(),
        }),
      )
      .optional(),
    coming_up: z.array(calendarItemSchema).default([]),
    academic_tasks: z
      .array(z.object({ key: z.string(), label: z.string(), badge: z.string(), state: z.string() }))
      .optional(),
    optional_modules: z
      .array(z.object({ key: z.string(), label: z.string(), on: z.boolean() }))
      .optional(),
    operations: z.array(operationSchema).default([]),
  }),
});

export type AdminDashboard = z.infer<typeof adminSchema>;

const lessonSchema = z.object({
  starts_at: z.string(),
  ends_at: z.string(),
  state: z.string(),
  subject: z.string(),
  school_class: classRef.optional(),
  teacher: text.optional(),
  room: text,
});

export type Lesson = z.infer<typeof lessonSchema>;

const teacherSchema = z.object({
  kind: z.literal("teacher"),
  date: z.string(),
  term: termSchema,
  greeting: z.string(),
  summary: text,
  actions: z.array(z.object({ key: z.string(), class: classRef.nullable().optional() })),
  widgets: z.object({
    todays_lessons: z.array(lessonSchema).default([]),
    my_classes: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          students: z.number(),
          role: text,
          average: num,
        }),
      )
      .default([]),
    my_students: z.object({ count: z.number(), classes: z.number() }),
    present_in_my_class: z
      .object({
        present: z.number().nullable(),
        students: z.number(),
        class_name: z.string(),
        status: z.string(),
      })
      .optional(),
    grading_progress: z
      .array(
        z.object({
          assessment: z.object({ id: z.string(), name: z.string(), date: z.string().nullable() }),
          school_class: classRef,
          subject: classRef,
          scored: z.number(),
          students: z.number(),
        }),
      )
      .optional(),
    to_grade: z
      .object({
        count: z.number(),
        assessment: z.string().nullable(),
        class_name: z.string().nullable(),
      })
      .optional(),
    remarks_due: z.object({ count: z.number(), due_on: z.string() }).optional(),
    announcements: z.array(announcementSchema).optional(),
  }),
});

export type TeacherDashboard = z.infer<typeof teacherSchema>;

const parentSchema = z.object({
  kind: z.literal("parent"),
  date: z.string(),
  term: termSchema,
  greeting: z.string(),
  summary: text,
  children: z.array(
    z.object({ id: z.string(), full_name: z.string(), class_name: text, selected: z.boolean() }),
  ),
  widgets: z.object({
    attendance: attendanceSchema.optional(),
    results: resultsSchema.nullable().optional(),
    fees: z
      .object({
        invoice: z.string(),
        number: z.string(),
        balance: money,
        total: money,
        paid: money,
        due_on: z.string().nullable(),
      })
      .nullable()
      .optional(),
    calendar: z.array(calendarItemSchema).default([]),
    operations: z.array(operationSchema).default([]),
    latest_message: z
      .object({
        conversation: z.string(),
        from: z.string(),
        from_role: text,
        body: z.string(),
        at: z.string().nullable(),
      })
      .nullable()
      .optional(),
  }),
});

export type ParentDashboard = z.infer<typeof parentSchema>;

const studentSchema = z.object({
  kind: z.literal("student"),
  date: z.string(),
  term: termSchema,
  greeting: z.string(),
  summary: text,
  class_name: text,
  widgets: z.object({
    today: z.array(lessonSchema).default([]),
    attendance: attendanceSchema.optional(),
    results: resultsSchema.nullable().optional(),
    upcoming_exams: z
      .array(
        z.object({
          subject: z.string(),
          assessment: z.string(),
          date: z.string(),
          starts_at: z.string().nullable(),
          venue: text,
        }),
      )
      .default([]),
    announcements: z.array(announcementSchema).optional(),
  }),
});

export type StudentDashboard = z.infer<typeof studentSchema>;

export const dashboardSchema = z.discriminatedUnion("kind", [
  adminSchema,
  teacherSchema,
  parentSchema,
  studentSchema,
]);

export type Dashboard = z.infer<typeof dashboardSchema>;

export const dashboardKeys = {
  all: ["school", "dashboard"] as const,
  one: (child: string) => ["school", "dashboard", child] as const,
};

/** Refreshed every 5 minutes while open, so "Now" and today's registers keep up. */
export function useDashboard(child: string) {
  return useQuery({
    queryKey: dashboardKeys.one(child),
    queryFn: ({ signal }) =>
      api.get("v1/dashboard/", {
        query: { child: child || undefined },
        schema: dashboardSchema,
        signal,
      }),
    refetchInterval: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}
