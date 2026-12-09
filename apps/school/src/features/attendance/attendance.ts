import type { Report, Sheet, SheetRow } from "./api";

export const STATUS_KEYS = ["present", "absent", "late", "excused"] as const;
export type StatusKey = (typeof STATUS_KEYS)[number];

export const STATUS_STYLE: Record<StatusKey, { on: string; tile: string }> = {
  present: { on: "bg-success text-white", tile: "bg-success-soft text-success-ink" },
  absent: { on: "bg-danger text-white", tile: "bg-danger-soft text-danger-ink" },
  late: { on: "bg-accent text-accent-foreground", tile: "bg-warning-soft text-warning-ink" },
  excused: { on: "bg-info-ink text-white", tile: "bg-info-soft text-info-ink" },
};

export const SESSION_SETTINGS = [
  { value: "morning", label: "Morning register only" },
  { value: "morning_afternoon", label: "Morning and afternoon registers" },
] as const;

export function todayIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface RegisterFilters {
  class: string;
  date: string;
  session: string;
}

export function registerFiltersFrom(params: URLSearchParams, today: string): RegisterFilters {
  const date = params.get("date") ?? "";
  return {
    class: params.get("class") ?? "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today,
    session: params.get("session") === "afternoon" ? "afternoon" : "morning",
  };
}

export function registerSearch(filters: RegisterFilters, today: string): string {
  const params = new URLSearchParams();
  if (filters.class) params.set("class", filters.class);
  if (filters.date && filters.date !== today) params.set("date", filters.date);
  if (filters.session !== "morning") params.set("session", filters.session);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export interface Mark {
  status: StatusKey | null;
  note: string;
}

export const marksFrom = (rows: SheetRow[]): Record<string, Mark> =>
  Object.fromEntries(
    rows.map((row) => [
      row.student.id,
      {
        status: (STATUS_KEYS as readonly string[]).includes(row.status ?? "")
          ? (row.status as StatusKey)
          : null,
        note: row.note,
      },
    ]),
  );

export function countMarks(marks: Record<string, Mark>) {
  const counts = { present: 0, absent: 0, late: 0, excused: 0, unmarked: 0 };
  for (const mark of Object.values(marks)) {
    if (mark.status) counts[mark.status] += 1;
    else counts.unmarked += 1;
  }
  return counts;
}

export function allPresent(marks: Record<string, Mark>): Record<string, Mark> {
  return Object.fromEntries(
    Object.entries(marks).map(([id, mark]) => [
      id,
      mark.status ? mark : { ...mark, status: "present" as const },
    ]),
  );
}

export function marksBody(rows: SheetRow[], marks: Record<string, Mark>) {
  return rows.flatMap((row) => {
    const mark = marks[row.student.id];
    return mark?.status
      ? [{ student: row.student.id, status: mark.status, note: mark.note.trim() }]
      : [];
  });
}

export function hasChanges(rows: SheetRow[], marks: Record<string, Mark>): boolean {
  return rows.some((row) => {
    const mark = marks[row.student.id];
    return (
      (mark?.status ?? null) !== (row.status ?? null) || (mark?.note ?? "").trim() !== row.note
    );
  });
}

export function registerState(
  sheet: Pick<Sheet, "register" | "problem">,
): "closed" | "submitted" | "draft" | "new" {
  if (sheet.problem) return "closed";
  if (sheet.register?.status === "submitted") return "submitted";
  if (sheet.register) return "draft";
  return "new";
}

export function savedMessage(submit: boolean, sms: number | undefined, resubmit: boolean): string {
  if (!submit) return "Draft saved. Submit the register when every student is marked.";
  const base = resubmit ? "Changes saved." : "Register submitted.";
  if (!sms) return base;
  return `${base} ${sms === 1 ? "1 guardian is" : `${sms} guardians are`} being texted.`;
}

export function rateTone(
  rate: number | null,
  target: number,
  followUp: number,
): "success" | "warning" | "danger" | "neutral" {
  if (rate === null) return "neutral";
  if (rate >= target) return "success";
  if (rate >= followUp) return "warning";
  return "danger";
}

export const percent = (rate: number | null): string =>
  rate === null ? "—" : `${rate.toFixed(rate % 1 === 0 ? 0 : 1)}%`;

export interface ReportFilters {
  level: string;
  class: string;
  period: string;
  start: string;
  end: string;
}

export const PERIODS = [
  { value: "this_week", label: "This week" },
  { value: "this_month", label: "This month" },
  { value: "this_term", label: "This term" },
  { value: "custom", label: "Dates…" },
] as const;

export function reportFiltersFrom(params: URLSearchParams): ReportFilters {
  const period = params.get("period") ?? "";
  return {
    level: params.get("level") ?? "",
    class: params.get("class") ?? "",
    period: PERIODS.some((item) => item.value === period) ? period : "this_term",
    start: params.get("start") ?? "",
    end: params.get("end") ?? "",
  };
}

export function reportSearch(filters: ReportFilters): string {
  const params = new URLSearchParams();
  if (filters.level) params.set("level", filters.level);
  if (filters.class) params.set("class", filters.class);
  if (filters.period !== "this_term") params.set("period", filters.period);
  if (filters.period === "custom") {
    if (filters.start) params.set("start", filters.start);
    if (filters.end) params.set("end", filters.end);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function reportQuery(filters: ReportFilters): Record<string, string | undefined> {
  const custom = filters.period === "custom";
  const ready = custom && filters.start && filters.end && filters.start <= filters.end;
  return {
    level: filters.level || undefined,
    school_class: filters.class || undefined,
    period: custom && !ready ? "this_term" : filters.period,
    start: ready ? filters.start : undefined,
    end: ready ? filters.end : undefined,
  };
}

export function lateCaption(report: Pick<Report, "late" | "late_peak_day">): string {
  if (report.late === 0 || !report.late_peak_day) return "Nobody late";
  return `Mostly ${report.late_peak_day}s`;
}

export function classOption(item: {
  name: string;
  is_class_teacher: boolean;
  class_teacher?: string | null;
}): string {
  if (item.is_class_teacher) return item.name;
  return item.class_teacher
    ? `${item.name} · ${item.class_teacher}`
    : `${item.name} · no class teacher`;
}

export function standInText(
  isClassTeacher: boolean,
  classTeacher: string | null | undefined,
  takenBy?: string | null,
): string | null {
  if (isClassTeacher) return null;
  if (takenBy) {
    return `This register was taken by ${takenBy}. Your changes are saved to it.`;
  }
  if (classTeacher) {
    return `You’re standing in for ${classTeacher}, the class teacher. The register will show you took it.`;
  }
  return "This class has no class teacher. You can take its register; set its class teacher on Classes.";
}
