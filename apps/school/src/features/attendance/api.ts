"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { offlineFirst } from "@/features/offline/cached";
import { isOfflineError } from "@/features/offline/network";
import {
  overlaySheet,
  queueRegister,
  registerKey,
  rosterFrom,
  rosterKey,
  sheetFromRoster,
  type RegisterItem,
  type Roster,
} from "@/features/offline/outbox";
import { drop, itemFor, put, recall, remember } from "@/features/offline/store";
import { api } from "@/lib/api";

/** Attendance (06/05, 06/13): backend apps/attendance/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

const classesSchema = z.object({
  sessions: z.array(z.object({ key: z.string(), label: z.string() })),
  sms_absent_default: z.boolean(),
  // Teachers: the classes they're class teacher of. Whole-school staff: every class, with
  // its class teacher's name (they stand in when the class teacher is away).
  results: z.array(
    ref.extend({ is_class_teacher: z.boolean(), class_teacher: z.string().nullish() }),
  ),
});

export type AttendanceClasses = z.infer<typeof classesSchema>;

const summarySchema = z.object({
  students: z.number(),
  present: z.number(),
  absent: z.number(),
  late: z.number(),
  excused: z.number(),
  unmarked: z.number(),
});

export const sheetSchema = z.object({
  school_class: ref.extend({ class_teacher: z.string().nullish() }),
  date: z.string(),
  session: z.string(),
  session_label: text,
  register: z
    .object({
      id: z.string(),
      status: z.string(),
      submitted_at: text,
      taken_by: text,
      stand_in: z.boolean().default(false),
      updated_at: text,
    })
    .nullable(),
  rows: z.array(
    z.object({
      student: z.object({
        id: z.string(),
        full_name: z.string(),
        initials: text,
        admission_number: text,
      }),
      status: z.string().nullable(),
      note: text,
    }),
  ),
  summary: summarySchema,
  statuses: z.array(z.object({ key: z.string(), label: z.string(), letter: z.string() })),
  send_sms_default: z.boolean().optional(),
  problem: z.string().nullish(),
  sms_queued: z.number().optional(),
  /** The API already had exactly this (a resend from a phone that lost the answer). */
  unchanged: z.boolean().optional(),
  /** Saved on this phone only, waiting to be sent (never from the API). */
  queued: z.boolean().optional(),
});

export type Sheet = z.infer<typeof sheetSchema>;
export type SheetRow = Sheet["rows"][number];

const countsSchema = z.object({
  present: z.number(),
  absent: z.number(),
  late: z.number(),
  excused: z.number(),
});

const historySchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      session: z.string(),
      status: z.string(),
      taken_by: z.string().nullable(),
      submitted_at: text,
      counts: countsSchema,
      rate: z.number().nullable(),
    }),
  ),
});

export type HistoryRow = z.infer<typeof historySchema>["results"][number];

const reportSchema = z.object({
  term: ref,
  period: z.object({ key: z.string(), label: z.string(), start: z.string(), end: z.string() }),
  target_rate: z.number(),
  follow_up_below: z.number(),
  counts: countsSchema,
  rate: z.number().nullable(),
  days_lost: z.number(),
  late: z.number(),
  late_peak_day: z.string().nullable(),
  weekly: z.array(z.object({ week: z.number(), label: z.string(), rate: z.number().nullable() })),
  by_weekday: z.array(z.object({ day: z.number(), name: z.string(), rate: z.number().nullable() })),
  below_count: z.number(),
  below: z.array(
    z.object({
      student: z.object({ id: z.string(), full_name: z.string(), admission_number: text }),
      school_class: text,
      days_absent: z.number(),
      rate: z.number(),
      guardian: z.object({ name: z.string(), phone: text }).nullable(),
    }),
  ),
});

export type Report = z.infer<typeof reportSchema>;

const settingsSchema = z.object({
  sessions: z.string(),
  sessions_label: text,
  target_rate: z.number(),
  follow_up_below: z.number(),
  sms_absent_default: z.boolean(),
  change_window_days: z.number(),
});

export type AttendanceSettings = z.infer<typeof settingsSchema>;

const classFiguresSchema = z.object({
  school_class: ref,
  term: ref,
  rate: z.number().nullable(),
  students: z.array(z.object({ student: z.string(), rate: z.number().nullable() })),
});

export const attendanceKeys = {
  all: ["school", "attendance"] as const,
  classes: ["school", "attendance", "classes"] as const,
  sheet: (classId: string, date: string, session: string) =>
    ["school", "attendance", "sheet", classId, date, session] as const,
  history: (query: Record<string, string | undefined>) =>
    ["school", "attendance", "history", query] as const,
  report: (query: Record<string, string | undefined>) =>
    ["school", "attendance", "report", query] as const,
  settings: ["school", "attendance", "settings"] as const,
  classFigures: (classId: string) => ["school", "attendance", "class", classId] as const,
};

export function fetchAttendanceClasses(signal?: AbortSignal) {
  return offlineFirst("attendance-classes", () =>
    api.get("v1/attendance/classes/", { schema: classesSchema, signal }),
  );
}

export function useAttendanceClasses(enabled = true) {
  return useQuery({
    queryKey: attendanceKeys.classes,
    queryFn: ({ signal }) => fetchAttendanceClasses(signal),
    enabled,
  });
}

/** The register as the phone has it: the API's copy (or a blank one from the class list for a
 * day never opened online), with anything waiting to be sent on top. */
async function keptSheet(classId: string, date: string, session: string) {
  const key = registerKey(classId, date, session);
  const saved = await recall<Sheet>(key);
  if (saved) return saved.value;
  const roster = await recall<Roster>(rosterKey(classId));
  if (!roster) return undefined;
  const classes = await recall<AttendanceClasses>("attendance-classes");
  const label = classes?.value.sessions.find((item) => item.key === session)?.label ?? "";
  return sheetFromRoster(roster.value, date, session, label);
}

export async function fetchSheet(
  classId: string,
  date: string,
  session: string,
  signal?: AbortSignal,
): Promise<Sheet> {
  const key = registerKey(classId, date, session);
  const sheet = await offlineFirst(
    key,
    async () => {
      const fresh = await api.get("v1/attendance/register/", {
        query: { school_class: classId, date, session },
        schema: sheetSchema,
        signal,
      });
      void remember(rosterKey(classId), rosterFrom(fresh));
      return fresh;
    },
    () => keptSheet(classId, date, session),
  );
  return overlaySheet(sheet, await itemFor<RegisterItem>(key));
}

export function useSheet(classId: string, date: string, session: string) {
  return useQuery({
    queryKey: attendanceKeys.sheet(classId, date, session),
    queryFn: ({ signal }) => fetchSheet(classId, date, session, signal),
    enabled: classId !== "" && date !== "",
    retry: false,
  });
}

export interface RegisterBody {
  school_class: string;
  date: string;
  session: string;
  marks: { student: string; status: string; note: string }[];
  submit: boolean;
  send_sms: boolean;
}

/** Without a connection the register is kept on this phone and sent later (P1). */
async function saveOrQueue({ label, ...body }: RegisterBody & { label?: string }): Promise<Sheet> {
  const key = registerKey(body.school_class, body.date, body.session);
  try {
    const sheet = await api.put("v1/attendance/register/", body, { schema: sheetSchema });
    void remember(key, sheet);
    await drop(key); // anything older waiting for this register is replaced by what just went
    return sheet;
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const kept = await keptSheet(body.school_class, body.date, body.session);
    if (!kept) throw error; // this browser couldn't keep anything (storage blocked)
    const item = queueRegister(
      await itemFor<RegisterItem>(key),
      body,
      kept.register?.updated_at || null,
      label ?? `Register · ${body.date}`,
    );
    await put(item);
    return { ...overlaySheet(kept, item), queued: true };
  }
}

export function useSaveRegister() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: saveOrQueue,
    onSuccess: (sheet, body) => {
      client.setQueryData(attendanceKeys.sheet(body.school_class, body.date, body.session), sheet);
      void client.invalidateQueries({ queryKey: ["school", "attendance", "history"] });
      void client.invalidateQueries({ queryKey: ["school", "attendance", "report"] });
      void client.invalidateQueries({ queryKey: ["school", "attendance", "class"] });
      void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
      void client.invalidateQueries({ queryKey: ["school", "students"] });
    },
  });
}

export function useHistory(query: { school_class: string; start?: string; end?: string }) {
  return useQuery({
    queryKey: attendanceKeys.history(query),
    queryFn: ({ signal }) =>
      api.get("v1/attendance/history/", { query, schema: historySchema, signal }),
    enabled: query.school_class !== "",
    placeholderData: keepPreviousData,
  });
}

export function useReport(query: Record<string, string | undefined>) {
  return useQuery({
    queryKey: attendanceKeys.report(query),
    queryFn: ({ signal }) =>
      api.get("v1/attendance/reports/", { query, schema: reportSchema, signal }),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAttendanceSettings(enabled = true) {
  return useQuery({
    queryKey: attendanceKeys.settings,
    queryFn: ({ signal }) => api.get("v1/attendance/settings/", { schema: settingsSchema, signal }),
    enabled,
  });
}

export function useSaveAttendanceSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<AttendanceSettings>) =>
      api.put("v1/attendance/settings/", body, { schema: settingsSchema }),
    onSuccess: (saved) => {
      client.setQueryData(attendanceKeys.settings, saved);
      void client.invalidateQueries({ queryKey: attendanceKeys.all });
      void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
    },
  });
}

/** A class's attendance this term (class detail). */
export function useClassFigures(classId: string, enabled = true) {
  return useQuery({
    queryKey: attendanceKeys.classFigures(classId),
    queryFn: ({ signal }) =>
      api.get(`v1/attendance/classes/${classId}/`, { schema: classFiguresSchema, signal }),
    enabled,
    retry: false,
  });
}
