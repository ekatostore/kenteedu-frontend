"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { offlineFirst } from "@/features/offline/cached";
import { isOfflineError } from "@/features/offline/network";
import { gradebookKey, overlayBook, queueScores, type ScoresItem } from "@/features/offline/outbox";
import { itemFor, put, recall, remember } from "@/features/offline/store";
import { api } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** Exams & results (06/06, 06/07, 06/16): backend apps/exams/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const ref = z.object({ id: z.string(), name: z.string() });

const optionsSchema = z.object({
  term: ref.extend({ year: text, starts_on: z.string(), ends_on: z.string() }),
  terms: z.array(ref),
  kinds: z.array(z.object({ key: z.string(), label: z.string() })),
  components: z.array(z.object({ key: z.string(), label: z.string() })),
  groups: z.array(z.object({ key: z.string(), label: z.string(), levels: z.array(ref) })),
  /** False for subject teachers: they set class work for what they teach (`teaching`). */
  whole_school: z.boolean().default(true),
  teaching: z.array(z.object({ subject: ref, classes: z.array(ref) })).default([]),
});

export type ExamOptions = z.infer<typeof optionsSchema>;

export const assessmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.string(),
  kind_label: text,
  component: z.string(),
  component_label: text,
  max_score: z.number(),
  weight: z.number().nullable(),
  subject: ref.nullable(),
  classes: z.array(ref),
  classes_label: text,
  starts_on: z.string().nullable(),
  ends_on: z.string().nullable(),
  progress: z.object({ scored: z.number(), expected: z.number() }),
  status: z.string(),
  status_label: text,
  timetable_published_at: text,
  /** Admins change any assessment; a teacher only the class work they set. */
  can_change: z.boolean().default(true),
});

export type Assessment = z.infer<typeof assessmentSchema>;

const assessmentsSchema = z.object({
  term: ref,
  weights: z.object({ class: z.number(), exam: z.number() }).nullable(),
  results: z.array(assessmentSchema),
});

const sheetInfoSchema = z.object({
  id: z.string().nullable(),
  status: z.string(),
  status_label: text,
  return_note: text,
  submitted_at: text,
  submitted_by: text.optional(),
  reviewed_at: text,
});

export type SheetInfo = z.infer<typeof sheetInfoSchema>;

const scoreSchema = z.object({ value: z.number().nullable(), mark: text });

export const gradebookSchema = z.object({
  term: ref,
  school_class: ref,
  subject: ref,
  teacher: z.object({ id: z.string(), full_name: z.string() }).nullable(),
  scale: z.object({
    id: z.string(),
    name: z.string(),
    class_weight: z.number(),
    exam_weight: z.number(),
  }),
  columns: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      kind: z.string(),
      component: z.string(),
      max_score: z.number(),
      share: z.number(),
    }),
  ),
  rows: z.array(
    z.object({
      student: z.object({
        id: z.string(),
        full_name: z.string(),
        initials: text,
        admission_number: text,
      }),
      scores: z.record(z.string(), scoreSchema),
      class_part: z.number().nullable(),
      exam_part: z.number().nullable(),
      total: z.number().nullable(),
      grade: z.string().nullable(),
      remark: text,
      own_remark: text,
      missing: z.number(),
      over_max: z.array(z.string()),
    }),
  ),
  summary: z.object({
    students: z.number(),
    scored: z.number(),
    average: z.number().nullable(),
    highest: z.number().nullable(),
    lowest: z.number().nullable(),
  }),
  problems: z.object({ over_max: z.number(), missing: z.number(), sentence: text }),
  sheet: sheetInfoSchema,
  can_edit: z.boolean(),
  marks: z.array(z.object({ key: z.string(), label: z.string() })),
  /** Offline changes someone else got to first (P1); see features/offline. */
  conflicts: z
    .array(
      z.object({
        student: z.string(),
        student_name: z.string(),
        assessment: z.string(),
        assessment_name: z.string(),
        yours: scoreSchema,
        theirs: scoreSchema,
        by: text,
        at: z.string().nullable(),
      }),
    )
    .optional(),
  /** Scores saved on this phone only, waiting to be sent (never from the API). */
  queued: z.boolean().optional(),
  import: z
    .object({
      applied: z.number(),
      unmatched_rows: z.array(z.unknown()).default([]),
      unknown_columns: z.array(z.unknown()).default([]),
      problems: z.array(z.string()).default([]),
    })
    .optional(),
});

export type Gradebook = z.infer<typeof gradebookSchema>;
export type GradebookRow = Gradebook["rows"][number];

const pickerSchema = z.object({
  results: z.array(
    z.object({
      school_class: ref,
      subject: ref,
      teacher: z.string().nullable(),
      mine: z.boolean(),
      status: z.string(),
    }),
  ),
});

export type GradebookChoice = z.infer<typeof pickerSchema>["results"][number];

const approvalSchema = z.object({
  term: ref,
  counts: z.object({
    waiting: z.number(),
    approved: z.number(),
    returned: z.number(),
    not_submitted: z.number(),
    total: z.number(),
  }),
  results: z.array(
    z.object({
      sheet: sheetInfoSchema,
      school_class: ref,
      subject: ref,
      teacher: z.string().nullable(),
      average: z.number().nullable(),
      flags: z.array(z.object({ kind: z.string(), label: z.string() })),
    }),
  ),
});

export type Approval = z.infer<typeof approvalSchema>;
export type ApprovalRow = Approval["results"][number];

export const examKeys = {
  all: ["school", "exams"] as const,
  options: (term: string) => ["school", "exams", "options", term] as const,
  assessments: (query: Record<string, string | undefined>) =>
    ["school", "exams", "assessments", query] as const,
  picker: (term: string) => ["school", "exams", "picker", term] as const,
  gradebook: (classId: string, subject: string, term: string) =>
    ["school", "exams", "gradebook", classId, subject, term] as const,
  approval: (query: Record<string, string | undefined>) =>
    ["school", "exams", "approval", query] as const,
};

export function useExamOptions(term = "", enabled = true) {
  return useQuery({
    enabled,
    queryKey: examKeys.options(term),
    queryFn: ({ signal }) =>
      api.get("v1/exams/options/", {
        query: { term: term || undefined },
        schema: optionsSchema,
        signal,
      }),
    staleTime: 60_000,
  });
}

export function useAssessments(query: { term?: string; status?: string; q?: string }) {
  return useQuery({
    queryKey: examKeys.assessments(query),
    queryFn: ({ signal }) =>
      api.get("v1/exams/assessments/", { query, schema: assessmentsSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

function useAfterExams() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: examKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

export function useSaveAssessment() {
  const after = useAfterExams();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string } & Record<string, unknown>) =>
      id
        ? api.patch(`v1/exams/assessments/${id}/`, body, { schema: assessmentSchema })
        : api.post("v1/exams/assessments/", body, { schema: assessmentSchema }),
    onSuccess: after,
  });
}

export function useDeleteAssessment() {
  const after = useAfterExams();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/exams/assessments/${id}/`),
    onSuccess: after,
  });
}

export function fetchGradebookChoices(term = "", signal?: AbortSignal) {
  return offlineFirst(`gradebook-choices:${term}`, () =>
    api.get("v1/exams/gradebook/classes/", {
      query: { term: term || undefined },
      schema: pickerSchema,
      signal,
    }),
  );
}

/** The gradebooks this person can open (their own class–subjects; everything for admins). */
export function useGradebookChoices(term = "") {
  return useQuery({
    queryKey: examKeys.picker(term),
    queryFn: ({ signal }) => fetchGradebookChoices(term, signal),
  });
}

/** The API's copy (kept on the phone for offline), with scores waiting to be sent on top. */
export async function fetchGradebook(
  classId: string,
  subject: string,
  term = "",
  signal?: AbortSignal,
): Promise<Gradebook> {
  const key = gradebookKey(classId, subject, term);
  const book = await offlineFirst(key, () =>
    api.get("v1/exams/gradebook/", {
      query: { school_class: classId, subject, term: term || undefined },
      schema: gradebookSchema,
      signal,
    }),
  );
  return overlayBook(book, await itemFor<ScoresItem>(key));
}

export function useGradebook(classId: string, subject: string, term = "") {
  return useQuery({
    queryKey: examKeys.gradebook(classId, subject, term),
    queryFn: ({ signal }) => fetchGradebook(classId, subject, term, signal),
    enabled: classId !== "" && subject !== "",
    retry: false,
  });
}

export interface ScoreChange {
  student: string;
  assessment: string;
  value: number | null;
  mark: string;
}

function useGradebookChange<T>(
  send: (body: T) => Promise<Gradebook>,
  key: (body: T) => readonly unknown[],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (book, body) => {
      client.setQueryData(key(body), book);
      void client.invalidateQueries({ queryKey: ["school", "exams", "picker"] });
      void client.invalidateQueries({ queryKey: ["school", "exams", "assessments"] });
      void client.invalidateQueries({ queryKey: ["school", "exams", "approval"] });
      void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
    },
  });
}

interface SheetKey {
  school_class: string;
  subject: string;
  term?: string;
}

const sheetKey = (body: SheetKey) =>
  examKeys.gradebook(body.school_class, body.subject, body.term ?? "");

type ScoresBody = SheetKey & { scores: ScoreChange[]; remarks: Record<string, string> };

/** Without a connection the scores are kept on this phone and sent later (P1). */
async function saveScoresOrQueue(body: ScoresBody): Promise<Gradebook> {
  const key = gradebookKey(body.school_class, body.subject, body.term ?? "");
  try {
    const book = await api.put("v1/exams/gradebook/", body, { schema: gradebookSchema });
    void remember(key, book);
    return overlayBook(book, await itemFor<ScoresItem>(key));
  } catch (error) {
    if (!isOfflineError(error)) throw error;
    const kept = (await recall<Gradebook>(key))?.value;
    if (!kept) throw error;
    const item = queueScores(
      await itemFor<ScoresItem>(key),
      { school_class: body.school_class, subject: body.subject, term: body.term },
      body.scores,
      body.remarks,
      kept,
      `${kept.school_class.name} · ${kept.subject.name}`,
    );
    await put(item);
    return { ...overlayBook(kept, item), queued: true };
  }
}

export function useSaveScores() {
  return useGradebookChange(saveScoresOrQueue, sheetKey);
}

export function useSubmitSheet() {
  return useGradebookChange(
    (body: SheetKey) => api.post("v1/exams/gradebook/submit/", body, { schema: gradebookSchema }),
    sheetKey,
  );
}

export function useImportScores() {
  return useGradebookChange((body: SheetKey & { file: File }) => {
    const form = new FormData();
    form.set("school_class", body.school_class);
    form.set("subject", body.subject);
    if (body.term) form.set("term", body.term);
    form.set("file", body.file);
    return postForm("v1/exams/gradebook/import/", form, gradebookSchema);
  }, sheetKey);
}

export function useApproval(query: { term?: string; tab: string; q?: string }, enabled = true) {
  return useQuery({
    queryKey: examKeys.approval(query),
    queryFn: ({ signal }) =>
      api.get("v1/exams/approval/", { query, schema: approvalSchema, signal }),
    placeholderData: keepPreviousData,
    enabled,
    retry: false,
  });
}

export function useApprove() {
  const after = useAfterExams();
  return useMutation({
    mutationFn: (sheets: string[]) =>
      api.post(
        "v1/exams/approval/approve/",
        { sheets },
        { schema: z.object({ approved: z.number() }) },
      ),
    onSuccess: after,
  });
}

export function useSendBack() {
  const after = useAfterExams();
  return useMutation({
    mutationFn: ({ sheet, note }: { sheet: string; note: string }) =>
      api.post(`v1/exams/approval/${sheet}/return/`, { note }),
    onSuccess: after,
  });
}

export function useRemind() {
  return useMutation({
    mutationFn: (term: string) =>
      api.post(
        "v1/exams/approval/remind/",
        { term: term || undefined },
        { schema: z.object({ teachers: z.number(), sheets: z.number() }) },
      ),
  });
}

// --- the exam timetable (06/14) -----------------------------------------------------------------

const clock = z.string().transform((value) => value.slice(0, 5));

export const paperSchema = z.object({
  id: z.string(),
  subject: ref,
  levels: z.array(ref),
  date: z.string(),
  starts_at: clock,
  ends_at: clock,
  venue: text,
  invigilators: z.array(z.object({ id: z.string(), full_name: z.string(), last_name: text })),
});

export type Paper = z.infer<typeof paperSchema>;

const timetableSchema = z.object({
  assessment: z.object({
    id: z.string(),
    name: z.string(),
    starts_on: z.string().nullable(),
    ends_on: z.string().nullable(),
    published_at: text,
  }),
  levels: z.array(ref),
  rows: z.array(
    z.object({
      date: z.string(),
      starts_at: clock,
      ends_at: clock,
      papers: z.record(z.string(), z.object({ id: z.string(), subject: z.string() })),
      invigilators: z.array(z.string()),
      venues: z.array(z.string()),
      ids: z.array(z.string()),
    }),
  ),
  papers: z.array(paperSchema),
  /** The papers the signed-in person invigilates (staff only). */
  my_papers: z.array(paperSchema).default([]),
  clashes: z.array(z.string()),
  clash_check_passed: z.boolean(),
});

export type ExamTimetable = z.infer<typeof timetableSchema>;
export type TimetableRow = ExamTimetable["rows"][number];

export const paperKeys = {
  all: ["school", "exams", "papers"] as const,
  grid: (assessment: string, group: string) =>
    ["school", "exams", "papers", assessment, group] as const,
};

export function useExamTimetable(assessment: string, group = "") {
  return useQuery({
    queryKey: paperKeys.grid(assessment, group),
    queryFn: ({ signal }) =>
      api.get(`v1/exams/assessments/${assessment}/papers/`, {
        query: { group: group || undefined },
        schema: timetableSchema,
        signal,
      }),
    enabled: assessment !== "",
    placeholderData: keepPreviousData,
    retry: false,
  });
}

function useAfterPapers() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: paperKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "exams", "assessments"] });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

export interface PaperBody {
  subject: string;
  levels: string[];
  date: string;
  starts_at: string;
  ends_at: string;
  venue: string;
  invigilators: string[];
}

export function useSavePaper(assessment: string) {
  const after = useAfterPapers();
  const answer = z.object({ paper: paperSchema, clashes: z.array(z.string()) });
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: PaperBody }) =>
      id
        ? api.patch(`v1/exams/papers/${id}/`, body, { schema: answer })
        : api.post(`v1/exams/assessments/${assessment}/papers/`, body, { schema: answer }),
    onSuccess: after,
  });
}

export function useDeletePaper() {
  const after = useAfterPapers();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/exams/papers/${id}/`),
    onSuccess: after,
  });
}

export function usePublishTimetable() {
  const after = useAfterPapers();
  return useMutation({
    mutationFn: (assessment: string) =>
      api.post(`v1/exams/assessments/${assessment}/publish-timetable/`, undefined, {
        schema: z.object({ published_at: text }),
      }),
    onSuccess: after,
  });
}
