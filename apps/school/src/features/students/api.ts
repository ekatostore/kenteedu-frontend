"use client";

import { paginated, type QueryParams } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { dashboardKeys } from "@/features/dashboard/api";
import { api } from "@/lib/api";

/** Students (05/01–03, 05/09): backend apps/people/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const num = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const ref = z.object({ id: z.string(), name: z.string() });

export const STUDENT_STATUSES = [
  "pending",
  "active",
  "withdrawn",
  "transferred",
  "graduated",
] as const;

export const studentRowSchema = z.object({
  id: z.string(),
  admission_number: text,
  full_name: z.string(),
  initials: text,
  photo: text,
  gender: text,
  age: z.number().nullable(),
  school_class: ref.nullable(),
  guardian: z.object({ name: z.string(), phone: text, relationship: text }).nullable(),
  status: z.string(),
  status_label: text,
  /** This term's attendance rate (G4); null without registers or the right to see it. */
  attendance_rate: z.number().nullish(),
  /** What's owing on issued invoices, "1450.00" (G4); null unless the office with Fees. */
  fees_balance: z.string().nullish(),
});

export type StudentRow = z.infer<typeof studentRowSchema>;

const studentListSchema = paginated(studentRowSchema).extend({
  /** Which of the extra columns this person gets. */
  columns: z.object({ attendance: z.boolean(), fees: z.boolean() }).optional(),
});

const portalSchema = z.object({ status: z.string(), label: text });

export const linkSchema = z.object({
  id: z.number(),
  guardian: z.object({
    id: z.string(),
    full_name: z.string(),
    initials: text,
    phone: text,
    email: text,
    occupation: text,
    portal: portalSchema,
  }),
  relationship: text,
  is_primary: z.boolean(),
  can_pick_up: z.boolean(),
  receives_invoices: z.boolean(),
});

export type GuardianLink = z.infer<typeof linkSchema>;

const healthSchema = z.object({
  blood_group: text,
  allergies: text,
  conditions: text,
  doctor: text,
  emergency_phone: text,
});

export type Health = z.infer<typeof healthSchema>;

export const studentSchema = studentRowSchema.extend({
  first_name: z.string(),
  middle_name: text,
  last_name: z.string(),
  date_of_birth: z.string().nullable(),
  nationality: text,
  religion: text,
  home_languages: text,
  address: text,
  digital_address: text,
  house: text,
  admission_date: z.string().nullable(),
  previous_school: text,
  guardians: z.array(linkSchema),
  health: healthSchema.nullable(),
  leaving: z
    .object({
      last_day: z.string(),
      reason: text,
      reason_label: text,
      new_school: text,
      note: text,
    })
    .nullable(),
  has_portal: z.boolean(),
  created_at: z.string().nullable().optional(),
  // A subject teacher sees the profile and guardians; attendance and results are the class
  // teacher's (and whole-school staff's).
  access: z
    .object({ attendance: z.boolean(), results: z.boolean() })
    .default({ attendance: true, results: true }),
});

export type Student = z.infer<typeof studentSchema>;

const statsSchema = z.object({
  enrolled: z.number(),
  girls: z.number(),
  boys: z.number(),
  new_this_term: z.number(),
  pending: z.number(),
  left: z.number(),
  average_attendance: num,
  year: z.string().nullable(),
  term: z.string().nullable(),
});

export type StudentStats = z.infer<typeof statsSchema>;

const classOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  level: z.string(),
  capacity: z.number(),
  enrolled: z.number(),
  free: z.number(),
});

export type ClassOption = z.infer<typeof classOptionSchema>;

const attendanceSchema = z.object({
  term: ref,
  counts: z.record(z.string(), z.number()),
  rate: num,
  days_absent: num,
  recent: z.array(z.object({ date: z.string(), session: text, status: z.string(), note: text })),
});

export type StudentAttendance = z.infer<typeof attendanceSchema>;

const reportCardSchema = z.object({
  term: z.object({ id: z.string(), name: z.string(), year: text }),
  school_class: ref.nullable(),
  status: z.string(),
  position: z.string().nullable(),
  average: num,
  attendance: z.object({ present: z.number(), days: z.number(), label: text }).nullable(),
  subjects: z.array(
    z.object({
      subject: ref,
      class_part: num,
      exam_part: num,
      total: num,
      grade: text,
      position: z.union([z.string(), z.number()]).nullable(),
      remark: text,
      approved: z.boolean(),
    }),
  ),
  weights: z.object({ class: z.number(), exam: z.number() }),
});

export type ReportCard = z.infer<typeof reportCardSchema>;

const guardianSearchSchema = paginated(
  z.object({
    id: z.string(),
    full_name: z.string(),
    phone: text,
    email: text,
    children: z.array(z.object({ id: z.string(), name: z.string(), relationship: text })),
  }),
);

export type GuardianOption = z.infer<typeof guardianSearchSchema>["results"][number];

export const studentKeys = {
  all: ["school", "students"] as const,
  list: (query: QueryParams) => ["school", "students", "list", query] as const,
  stats: ["school", "students", "stats"] as const,
  classes: ["school", "students", "classes"] as const,
  one: (id: string) => ["school", "students", "one", id] as const,
  attendance: (id: string) => ["school", "students", "attendance", id] as const,
  card: (id: string) => ["school", "students", "card", id] as const,
  guardians: (q: string) => ["school", "students", "guardian-search", q] as const,
};

export function useStudents(query: QueryParams) {
  return useQuery({
    queryKey: studentKeys.list(query),
    queryFn: ({ signal }) => api.get("v1/students/", { query, schema: studentListSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useStudentStats() {
  return useQuery({
    queryKey: studentKeys.stats,
    queryFn: ({ signal }) => api.get("v1/students/stats/", { schema: statsSchema, signal }),
  });
}

export function useClassOptions() {
  return useQuery({
    queryKey: studentKeys.classes,
    queryFn: async ({ signal }) => {
      const data = await api.get("v1/students/class-options/", {
        schema: z.object({ results: z.array(classOptionSchema) }),
        signal,
      });
      return data.results;
    },
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: studentKeys.one(id),
    queryFn: ({ signal }) => api.get(`v1/students/${id}/`, { schema: studentSchema, signal }),
  });
}

export function useStudentAttendance(id: string, enabled: boolean) {
  return useQuery({
    queryKey: studentKeys.attendance(id),
    queryFn: ({ signal }) =>
      api.get(`v1/attendance/students/${id}/`, { schema: attendanceSchema, signal }),
    enabled,
    retry: false,
  });
}

export function useReportCard(id: string, enabled: boolean) {
  return useQuery({
    queryKey: studentKeys.card(id),
    queryFn: ({ signal }) =>
      api.get(`v1/exams/report-cards/${id}/`, { schema: reportCardSchema, signal }),
    enabled,
    retry: false,
  });
}

/** "Link existing guardian": search by name, phone or a child. */
export function useGuardianSearch(q: string) {
  return useQuery({
    queryKey: studentKeys.guardians(q),
    queryFn: ({ signal }) =>
      api.get("v1/guardians/", {
        query: { q, page_size: 8 },
        schema: guardianSearchSchema,
        signal,
      }),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

/** Lists, figures and the dashboard change with any change to a student. */
function useRefreshStudents() {
  const client = useQueryClient();
  return (student?: Student) => {
    void client.invalidateQueries({ queryKey: ["school", "students", "list"] });
    void client.invalidateQueries({ queryKey: studentKeys.stats });
    void client.invalidateQueries({ queryKey: studentKeys.classes });
    void client.invalidateQueries({ queryKey: dashboardKeys.all });
    if (student) client.setQueryData(studentKeys.one(student.id), student);
  };
}

export function useEnroll() {
  const refresh = useRefreshStudents();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/students/", body, { schema: studentSchema }),
    onSuccess: (student) => refresh(student),
  });
}

export function useUpdateStudent(id: string) {
  const refresh = useRefreshStudents();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.patch(`v1/students/${id}/`, body, { schema: studentSchema }),
    onSuccess: (student) => refresh(student),
  });
}

export interface LeaveInput {
  reason: string;
  last_day: string;
  new_school: string;
  note: string;
}

export function useLeave(id: string) {
  const refresh = useRefreshStudents();
  return useMutation({
    mutationFn: (body: LeaveInput) =>
      api.post(`v1/students/${id}/leave/`, body, { schema: studentSchema }),
    onSuccess: (student) => refresh(student),
  });
}

export function useRestore(id: string) {
  const refresh = useRefreshStudents();
  return useMutation({
    mutationFn: () => api.post(`v1/students/${id}/restore/`, {}, { schema: studentSchema }),
    onSuccess: (student) => refresh(student),
  });
}

/** Guardian links change the profile: it's fetched again. */
function useRefreshProfile(id: string) {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: studentKeys.one(id) });
    void client.invalidateQueries({ queryKey: ["school", "students", "list"] });
    void client.invalidateQueries({ queryKey: ["school", "guardians"] });
  };
}

export function useLinkGuardian(studentId: string) {
  const refresh = useRefreshProfile(studentId);
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post(`v1/students/${studentId}/guardians/`, body, { schema: linkSchema }),
    onSuccess: refresh,
  });
}

export function useUpdateLink(studentId: string) {
  const refresh = useRefreshProfile(studentId);
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      relationship?: string;
      is_primary?: boolean;
      can_pick_up?: boolean;
      receives_invoices?: boolean;
    }) => api.patch(`v1/students/${studentId}/guardians/${id}/`, body, { schema: linkSchema }),
    onSuccess: refresh,
  });
}

export function useUnlink(studentId: string) {
  const refresh = useRefreshProfile(studentId);
  return useMutation({
    mutationFn: (id: number) => api.delete(`v1/students/${studentId}/guardians/${id}/`),
    onSuccess: refresh,
  });
}

const inviteSchema = z.object({}).catchall(z.unknown());

export function useInviteGuardian(studentId: string) {
  const refresh = useRefreshProfile(studentId);
  return useMutation({
    mutationFn: (guardianId: string) =>
      api.post("v1/guardians/invite/", { guardians: [guardianId] }, { schema: inviteSchema }),
    onSuccess: refresh,
  });
}
