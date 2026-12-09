import type { RegisterBody, Sheet } from "@/features/attendance/api";
import type { Gradebook, ScoreChange } from "@/features/exams/api";

export type ItemStatus = "waiting" | "conflict" | "refused";

interface ItemBase {
  key: string;
  label: string;
  status: ItemStatus;
  problem?: string;
}

export interface RegisterItem extends ItemBase {
  kind: "register";
  body: RegisterBody;
  base: string | null;
  force?: boolean;
}

export interface Cell {
  student: string;
  assessment: string;
  value: number | null;
  mark: string;
  base_value: number | null;
  base_mark: string;
  force?: boolean;
}

export interface ScoreConflict {
  student: string;
  student_name: string;
  assessment: string;
  assessment_name: string;
  yours: { value: number | null; mark: string };
  theirs: { value: number | null; mark: string };
  by: string;
  at: string | null;
}

export interface SheetRef {
  school_class: string;
  subject: string;
  term?: string;
}

export interface ScoresItem extends ItemBase {
  kind: "scores";
  sheet: SheetRef;
  cells: Record<string, Cell>;
  remarks: Record<string, string>;
  conflicts?: ScoreConflict[];
}

export interface MessageItem extends ItemBase {
  kind: "message";
  conversation: string;
  body: { text: string; reply_to: string | null; mentions: string[]; client_id: string };
  sent_at: string;
  reply?: { id: string; sender: string; body: string } | null;
}

export type OutboxItem = RegisterItem | ScoresItem | MessageItem;

export const DAYS_KEPT = 7;

export const registerKey = (classId: string, date: string, session: string) =>
  `register:${classId}:${date}:${session}`;

export const gradebookKey = (classId: string, subject: string, term = "") =>
  `gradebook:${classId}:${subject}:${term}`;

export const rosterKey = (classId: string) => `roster:${classId}`;

export const messageKey = (clientId: string) => `message:${clientId}`;

const cellId = (student: string, assessment: string) => `${student}:${assessment}`;

export function queueRegister(
  existing: RegisterItem | undefined,
  body: RegisterBody,
  base: string | null,
  label: string,
): RegisterItem {
  return {
    kind: "register",
    key: registerKey(body.school_class, body.date, body.session),
    label,
    status: "waiting",
    body,
    base: existing ? existing.base : base,
    force: existing?.force,
  };
}

function summaryOf(rows: Sheet["rows"]): Sheet["summary"] {
  const summary = {
    students: rows.length,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    unmarked: 0,
  };
  for (const row of rows) {
    if (row.status === "present") summary.present += 1;
    else if (row.status === "absent") summary.absent += 1;
    else if (row.status === "late") summary.late += 1;
    else if (row.status === "excused") summary.excused += 1;
    else summary.unmarked += 1;
  }
  return summary;
}

export function overlaySheet(sheet: Sheet, item: RegisterItem | undefined): Sheet {
  if (!item) return sheet;
  const marks = new Map(item.body.marks.map((mark) => [mark.student, mark]));
  const rows = sheet.rows.map((row) => {
    const mark = marks.get(row.student.id);
    return mark ? { ...row, status: mark.status, note: mark.note } : row;
  });
  const submitted = item.body.submit || sheet.register?.status === "submitted";
  return {
    ...sheet,
    rows,
    summary: summaryOf(rows),
    register: {
      id: sheet.register?.id ?? "",
      status: submitted ? "submitted" : "draft",
      submitted_at: sheet.register?.submitted_at ?? "",
      taken_by: sheet.register?.taken_by ?? "",
      stand_in: sheet.register?.stand_in ?? false,
      updated_at: sheet.register?.updated_at ?? "",
    },
  };
}

export interface Roster {
  school_class: Sheet["school_class"];
  rows: Sheet["rows"];
  statuses: Sheet["statuses"];
  send_sms_default?: boolean;
}

export function rosterFrom(sheet: Sheet): Roster {
  return {
    school_class: sheet.school_class,
    rows: sheet.rows.map((row) => ({ ...row, status: null, note: "" })),
    statuses: sheet.statuses,
    send_sms_default: sheet.send_sms_default,
  };
}

export function sheetFromRoster(
  roster: Roster,
  date: string,
  session: string,
  sessionLabel: string,
): Sheet {
  const rows = roster.rows.map((row) => ({ ...row, status: null, note: "" }));
  return {
    school_class: roster.school_class,
    date,
    session,
    session_label: sessionLabel,
    register: null,
    rows,
    summary: summaryOf(rows),
    statuses: roster.statuses,
    send_sms_default: roster.send_sms_default,
    problem: null,
  };
}

export function registerRequest(item: RegisterItem) {
  return {
    ...item.body,
    base_updated_at: item.base,
    offline: true,
    force: item.force ?? false,
  };
}

function serverCell(book: Gradebook | undefined, student: string, assessment: string) {
  const score = book?.rows.find((row) => row.student.id === student)?.scores[assessment];
  return { value: score?.value ?? null, mark: score?.mark ?? "" };
}

export function queueScores(
  existing: ScoresItem | undefined,
  sheet: SheetRef,
  changes: ScoreChange[],
  remarks: Record<string, string>,
  server: Gradebook | undefined,
  label: string,
): ScoresItem {
  const cells = { ...(existing?.cells ?? {}) };
  for (const change of changes) {
    const id = cellId(change.student, change.assessment);
    const before = cells[id];
    const base = before
      ? { value: before.base_value, mark: before.base_mark }
      : serverCell(server, change.student, change.assessment);
    cells[id] = {
      student: change.student,
      assessment: change.assessment,
      value: change.mark ? null : change.value,
      mark: change.mark,
      base_value: base.value,
      base_mark: base.mark,
      force: before?.force,
    };
  }
  return {
    kind: "scores",
    key: gradebookKey(sheet.school_class, sheet.subject, sheet.term ?? ""),
    label,
    status: existing?.status === "conflict" ? "conflict" : "waiting",
    sheet,
    cells,
    remarks: { ...(existing?.remarks ?? {}), ...remarks },
    conflicts: existing?.conflicts,
  };
}

export function overlayBook(book: Gradebook, item: ScoresItem | undefined): Gradebook {
  if (!item) return book;
  return {
    ...book,
    rows: book.rows.map((row) => {
      const scores = { ...row.scores };
      let touched = false;
      for (const cell of Object.values(item.cells)) {
        if (cell.student !== row.student.id) continue;
        scores[cell.assessment] = { value: cell.value, mark: cell.mark };
        touched = true;
      }
      const remark = item.remarks[row.student.id];
      return touched || remark !== undefined
        ? { ...row, scores, own_remark: remark ?? row.own_remark }
        : row;
    }),
  };
}

export function scoresRequest(item: ScoresItem) {
  return {
    ...item.sheet,
    scores: Object.values(item.cells).map((cell) =>
      cell.force
        ? { student: cell.student, assessment: cell.assessment, value: cell.value, mark: cell.mark }
        : {
            student: cell.student,
            assessment: cell.assessment,
            value: cell.value,
            mark: cell.mark,
            base_value: cell.base_value,
            base_mark: cell.base_mark,
          },
    ),
    remarks: item.remarks,
  };
}

export function afterScores(item: ScoresItem, conflicts: ScoreConflict[]): ScoresItem | null {
  if (conflicts.length === 0) return null;
  const left: Record<string, Cell> = {};
  for (const conflict of conflicts) {
    const id = cellId(conflict.student, conflict.assessment);
    const cell = item.cells[id];
    if (cell) left[id] = cell;
  }
  return { ...item, cells: left, remarks: {}, conflicts, status: "conflict", problem: undefined };
}

export function resolveScores(
  item: ScoresItem,
  choices: Record<string, "mine" | "theirs">,
): ScoresItem | null {
  const cells: Record<string, Cell> = {};
  for (const [id, cell] of Object.entries(item.cells)) {
    const choice = choices[id] ?? "theirs";
    if (choice === "mine") cells[id] = { ...cell, force: true };
  }
  if (Object.keys(cells).length === 0) return null;
  return { ...item, cells, conflicts: undefined, status: "waiting", problem: undefined };
}

export const conflictId = (conflict: ScoreConflict) =>
  cellId(conflict.student, conflict.assessment);

export function stale(lastUsed: string | undefined, now: Date, days = DAYS_KEPT): boolean {
  if (!lastUsed) return true;
  const used = Date.parse(lastUsed);
  return Number.isNaN(used) || now.getTime() - used > days * 24 * 60 * 60 * 1000;
}

export function counts(items: OutboxItem[]) {
  return {
    waiting: items.filter((item) => item.status === "waiting").length,
    conflict: items.filter((item) => item.status === "conflict").length,
    refused: items.filter((item) => item.status === "refused").length,
    total: items.length,
  };
}

export function changesText(count: number): string {
  return `${count} ${count === 1 ? "change" : "changes"}`;
}

export function registerDifferences(item: RegisterItem, server: Sheet) {
  const mine = new Map(item.body.marks.map((mark) => [mark.student, mark]));
  return server.rows.flatMap((row) => {
    const mark = mine.get(row.student.id);
    if (!mark) return [];
    if (mark.status === row.status && mark.note === row.note) return [];
    return [
      {
        student: row.student.full_name,
        mine: mark.status,
        theirs: row.status,
      },
    ];
  });
}

export function queueMessage(
  conversation: string,
  title: string,
  body: MessageItem["body"],
  reply: MessageItem["reply"] = null,
  now: Date = new Date(),
): MessageItem {
  return {
    kind: "message",
    key: messageKey(body.client_id),
    label: `Message to ${title}`,
    status: "waiting",
    conversation,
    body,
    sent_at: now.toISOString(),
    reply,
  };
}
