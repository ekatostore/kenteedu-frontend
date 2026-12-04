"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Report cards (06/08): backend apps/exams/views.py (ReportCard* views). */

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

export const cardSchema = z.object({
  school: z.object({
    name: text,
    address: text,
    phone: text,
    motto: text,
    footer: text,
  }),
  term: z.object({ id: z.string(), name: z.string(), year: text }),
  student: z.object({
    id: z.string(),
    full_name: z.string(),
    admission_number: text,
    house: text,
  }),
  school_class: ref,
  status: z.string(),
  published_at: text,
  position: z.string().nullable(),
  average: num,
  attendance: z.object({ present: z.number(), days: z.number(), label: text }).nullable(),
  next_term_begins: text,
  subjects: z.array(
    z.object({
      subject: ref,
      class_part: num,
      exam_part: num,
      total: num,
      grade: z.string().nullable(),
      position: z.string().nullable(),
      remark: text,
      approved: z.boolean(),
    }),
  ),
  weights: z.object({ class: z.number(), exam: z.number() }),
  remarks: z.object({
    conduct: text,
    interests: text,
    class_teacher_remark: text,
    head_remark: text,
    promoted_to: text,
  }),
  signatures: z.object({ class_teacher: text, head_title: text, head_name: text }),
  grading_key: z.array(
    z.object({ grade: z.string(), low: z.number(), high: z.number(), interpretation: text }),
  ),
  all_approved: z.boolean(),
});

export type Card = z.infer<typeof cardSchema>;
export type Remarks = Card["remarks"];

const classCardsSchema = z.object({
  school_class: ref,
  term: ref,
  class_average: num,
  remarks_done: z.number(),
  students: z.number(),
  published: z.number(),
  all_approved: z.boolean(),
  not_approved: z.array(z.string()),
  results: z.array(
    z.object({
      student: z.object({ id: z.string(), full_name: z.string(), admission_number: text }),
      status: z.string(),
      remark_done: z.boolean(),
      average: num,
      position: z.string().nullable(),
    }),
  ),
});

export type ClassCards = z.infer<typeof classCardsSchema>;

const myCardsSchema = z.object({
  results: z.array(
    z.object({
      student: z.object({ id: z.string(), full_name: z.string() }),
      term: z.object({ id: z.string(), name: z.string(), year: text }),
      school_class: text,
      published_at: text,
    }),
  ),
});

export type MyCard = z.infer<typeof myCardsSchema>["results"][number];

export const cardKeys = {
  all: ["school", "report-cards"] as const,
  list: (classId: string, term: string) =>
    ["school", "report-cards", "class", classId, term] as const,
  card: (studentId: string, term: string) =>
    ["school", "report-cards", "card", studentId, term] as const,
  mine: ["school", "report-cards", "mine"] as const,
};

export function useClassCards(classId: string, term = "") {
  return useQuery({
    queryKey: cardKeys.list(classId, term),
    queryFn: ({ signal }) =>
      api.get("v1/exams/report-cards/", {
        query: { school_class: classId, term: term || undefined },
        schema: classCardsSchema,
        signal,
      }),
    enabled: classId !== "",
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useCard(studentId: string, term = "") {
  return useQuery({
    queryKey: cardKeys.card(studentId, term),
    queryFn: ({ signal }) =>
      api.get(`v1/exams/report-cards/${studentId}/`, {
        query: { term: term || undefined },
        schema: cardSchema,
        signal,
      }),
    enabled: studentId !== "",
    retry: false,
  });
}

export function useMyCards(enabled = true) {
  return useQuery({
    queryKey: cardKeys.mine,
    queryFn: ({ signal }) =>
      api.get("v1/exams/report-cards/mine/", { schema: myCardsSchema, signal }),
    enabled,
  });
}

export function useSaveRemarks() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      student,
      term,
      changes,
    }: {
      student: string;
      term: string;
      changes: Partial<Remarks>;
    }) =>
      api.patch(`v1/exams/report-cards/${student}/`, changes, {
        query: { term: term || undefined },
        schema: cardSchema,
      }),
    onSuccess: (card, { student, term }) => {
      client.setQueryData(cardKeys.card(student, term), card);
      void client.invalidateQueries({ queryKey: ["school", "report-cards", "class"] });
    },
  });
}

function useAfterPublish() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: cardKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "students"] });
    void client.invalidateQueries({ queryKey: ["school", "exams", "approval"] });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
  };
}

export function usePublishCards() {
  const after = useAfterPublish();
  return useMutation({
    mutationFn: (body: { school_class: string; term?: string; notify: boolean }) =>
      api.post("v1/exams/report-cards/publish/", body, {
        schema: z.object({ published: z.number(), sms_queued: z.number() }),
      }),
    onSuccess: after,
  });
}

export function useUnpublishCards() {
  const after = useAfterPublish();
  return useMutation({
    mutationFn: (body: { school_class: string; term?: string }) =>
      api.post("v1/exams/report-cards/unpublish/", body, {
        schema: z.object({ unpublished: z.number() }),
      }),
    onSuccess: after,
  });
}
