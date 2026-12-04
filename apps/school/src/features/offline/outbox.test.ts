import { describe, expect, it } from "vitest";

import type { Sheet } from "@/features/attendance/api";
import type { Gradebook } from "@/features/exams/api";

import {
  afterScores,
  changesText,
  counts,
  overlayBook,
  overlaySheet,
  queueRegister,
  queueScores,
  registerDifferences,
  registerRequest,
  resolveScores,
  rosterFrom,
  scoresRequest,
  sheetFromRoster,
  stale,
  type ScoreConflict,
} from "./outbox";

const student = (id: string, full_name: string) => ({
  id,
  full_name,
  initials: "",
  admission_number: `NB-${id}`,
});

const sheet: Sheet = {
  school_class: { id: "c1", name: "JHS 1A", class_teacher: "Kojo Mensah" },
  date: "2026-12-03",
  session: "morning",
  session_label: "Morning",
  register: {
    id: "r1",
    status: "draft",
    submitted_at: "",
    taken_by: "Kojo Mensah",
    stand_in: false,
    updated_at: "2026-12-03T08:00:00.000Z",
  },
  rows: [
    { student: student("s1", "Efua Boateng"), status: "present", note: "" },
    { student: student("s2", "Yaw Darko"), status: null, note: "" },
  ],
  summary: { students: 2, present: 1, absent: 0, late: 0, excused: 0, unmarked: 1 },
  statuses: [{ key: "present", label: "Present", letter: "P" }],
  send_sms_default: true,
  problem: null,
};

const body = (marks: { student: string; status: string }[], submit = true) => ({
  school_class: "c1",
  date: "2026-12-03",
  session: "morning",
  marks: marks.map((mark) => ({ ...mark, note: "" })),
  submit,
  send_sms: true,
});

describe("registers taken offline", () => {
  it("keeps the first base when the same register changes again", () => {
    const first = queueRegister(undefined, body([{ student: "s1", status: "absent" }]), "t0", "x");
    expect(first.key).toBe("register:c1:2026-12-03:morning");
    expect(first.base).toBe("t0");
    const second = queueRegister(first, body([{ student: "s1", status: "late" }]), "t9", "x");
    expect(second.base).toBe("t0");
    expect(second.body.marks[0]?.status).toBe("late");
    expect(registerRequest(second)).toEqual({
      ...second.body,
      base_updated_at: "t0",
      offline: true,
      force: false,
    });
  });

  it("shows what's waiting on top of the register", () => {
    const item = queueRegister(
      undefined,
      body([
        { student: "s1", status: "absent" },
        { student: "s2", status: "present" },
      ]),
      null,
      "x",
    );
    const shown = overlaySheet(sheet, item);
    expect(shown.rows.map((row) => row.status)).toEqual(["absent", "present"]);
    expect(shown.summary).toEqual({
      students: 2,
      present: 1,
      absent: 1,
      late: 0,
      excused: 0,
      unmarked: 0,
    });
    expect(shown.register?.status).toBe("submitted");
    expect(overlaySheet(sheet, undefined)).toBe(sheet);
  });

  it("builds a blank register from the class list for a day never opened", () => {
    const blank = sheetFromRoster(rosterFrom(sheet), "2026-12-04", "morning", "Morning");
    expect(blank.register).toBe(null);
    expect(blank.date).toBe("2026-12-04");
    expect(blank.rows.map((row) => row.status)).toEqual([null, null]);
    expect(blank.summary.unmarked).toBe(2);
  });

  it("lists the marks that differ from the school's", () => {
    const item = queueRegister(
      undefined,
      body([
        { student: "s1", status: "present" },
        { student: "s2", status: "absent" },
      ]),
      null,
      "x",
    );
    expect(registerDifferences(item, sheet)).toEqual([
      { student: "Yaw Darko", mine: "absent", theirs: null },
    ]);
  });
});

const book = {
  school_class: { id: "c1", name: "JHS 1A" },
  subject: { id: "m", name: "Mathematics" },
  rows: [
    {
      student: student("s1", "Efua Boateng"),
      scores: { t1: { value: 6, mark: "" } },
      own_remark: "",
    },
    { student: student("s2", "Nii Lartey"), scores: {}, own_remark: "" },
  ],
} as unknown as Gradebook;

const ref = { school_class: "c1", subject: "m" };

describe("scores typed offline", () => {
  it("remembers each cell's value before the first offline change", () => {
    const first = queueScores(
      undefined,
      ref,
      [{ student: "s1", assessment: "t1", value: 7, mark: "" }],
      {},
      book,
      "JHS 1A · Mathematics",
    );
    const second = queueScores(
      first,
      ref,
      [
        { student: "s1", assessment: "t1", value: 8, mark: "" },
        { student: "s2", assessment: "t1", value: null, mark: "absent" },
      ],
      { s2: "Was ill" },
      { ...book, rows: [] } as unknown as Gradebook,
      "JHS 1A · Mathematics",
    );
    expect(second.key).toBe("gradebook:c1:m:");
    expect(second.cells["s1:t1"]).toEqual({
      student: "s1",
      assessment: "t1",
      value: 8,
      mark: "",
      base_value: 6,
      base_mark: "",
      force: undefined,
    });
    expect(second.cells["s2:t1"]?.base_value).toBe(null);
    expect(scoresRequest(second).scores).toEqual([
      { student: "s1", assessment: "t1", value: 8, mark: "", base_value: 6, base_mark: "" },
      {
        student: "s2",
        assessment: "t1",
        value: null,
        mark: "absent",
        base_value: null,
        base_mark: "",
      },
    ]);
    const shown = overlayBook(book, second);
    expect(shown.rows[0]?.scores.t1).toEqual({ value: 8, mark: "" });
    expect(shown.rows[1]?.scores.t1).toEqual({ value: null, mark: "absent" });
    expect(shown.rows[1]?.own_remark).toBe("Was ill");
  });

  it("keeps only the conflicts, then sends the person's choices", () => {
    const item = queueScores(
      undefined,
      ref,
      [
        { student: "s1", assessment: "t1", value: 7, mark: "" },
        { student: "s2", assessment: "t1", value: 5, mark: "" },
      ],
      {},
      book,
      "x",
    );
    const conflict: ScoreConflict = {
      student: "s1",
      student_name: "Efua Boateng",
      assessment: "t1",
      assessment_name: "Test 1",
      yours: { value: 7, mark: "" },
      theirs: { value: 8, mark: "" },
      by: "Ama Owusu",
      at: null,
    };
    expect(afterScores(item, [])).toBe(null);
    const left = afterScores(item, [conflict]);
    expect(Object.keys(left?.cells ?? {})).toEqual(["s1:t1"]);
    expect(left?.status).toBe("conflict");
    expect(resolveScores(left!, { "s1:t1": "theirs" })).toBe(null);
    const mine = resolveScores(left!, { "s1:t1": "mine" });
    expect(mine?.status).toBe("waiting");
    expect(scoresRequest(mine!).scores).toEqual([
      { student: "s1", assessment: "t1", value: 7, mark: "" },
    ]);
  });
});

describe("the device", () => {
  it("forgets people who haven't opened the app for 7 days", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(stale("2026-12-04T12:00:00Z", now)).toBe(false);
    expect(stale("2026-12-03T11:00:00Z", now)).toBe(true);
    expect(stale(undefined, now)).toBe(true);
  });

  it("counts what's waiting", () => {
    const waiting = queueRegister(undefined, body([]), null, "a");
    expect(counts([waiting, { ...waiting, status: "conflict" }])).toEqual({
      waiting: 1,
      conflict: 1,
      refused: 0,
      total: 2,
    });
    expect(changesText(1)).toBe("1 change");
    expect(changesText(3)).toBe("3 changes");
  });
});
