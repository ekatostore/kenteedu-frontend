"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Lesson notes: backend apps/lesson_notes/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

const weekSchema = z.object({
  starts_on: z.string(),
  number: z.number(),
  label: z.string(),
});

const optionsSchema = z.object({
  term: z.object({ id: z.string(), name: z.string(), year: text }),
  terms: z.array(ref),
  weeks: z.array(weekSchema.extend({ is_break: z.boolean(), due_on: z.string() })),
  this_week: z.string(),
  teaching: z.array(z.object({ subject: ref, classes: z.array(ref) })),
  can_write: z.boolean(),
  is_reviewer: z.boolean(),
  reviews_everything: z.boolean(),
  settings: z.object({ due_weekday: z.number(), due_day: z.string(), reminders: z.boolean() }),
});

export type NoteOptions = z.infer<typeof optionsSchema>;

export const lessonSchema = z.object({
  date: text,
  duration: text,
  starter: text,
  main: text,
  reflection: text,
  assessment: text,
});

export type Lesson = z.infer<typeof lessonSchema>;

const noteSchema = z.object({
  id: z.string(),
  term: ref,
  week: weekSchema,
  due_on: z.string(),
  overdue: z.boolean(),
  subject: ref,
  classes: z.array(ref),
  classes_label: text,
  teacher: z.object({ id: z.string(), full_name: text }),
  strand: text,
  sub_strand: text,
  status: z.string(),
  status_label: text,
  submitted_at: text,
  submitted_late: z.boolean(),
  reviewed_at: text,
  reviewed_by: text,
  review_comment: text,
  lesson_count: z.number(),
  mine: z.boolean(),
  can_edit: z.boolean(),
  can_delete: z.boolean(),
  can_review: z.boolean(),
});

export type NoteSummary = z.infer<typeof noteSchema>;

const fullNoteSchema = noteSchema.extend({
  content_standard: text,
  indicators: text,
  performance_indicators: text,
  core_competencies: text,
  key_words: text,
  materials: text,
  references: text,
  subject_notes: text,
  lessons: z.array(lessonSchema),
  missing: z.record(z.string(), z.string()),
});

export type Note = z.infer<typeof fullNoteSchema>;

const overviewSchema = z.object({
  week: weekSchema.nullable(),
  due_on: z.string(),
  is_break: z.boolean(),
  counts: z.object({
    approved: z.number(),
    submitted: z.number(),
    returned: z.number(),
    missing: z.number(),
  }),
  results: z.array(
    z.object({
      teacher: z.object({ id: z.string(), full_name: text }),
      subject: ref,
      classes: z.array(ref),
      status: z.string(),
      late: z.boolean(),
      note: z.string().nullable(),
    }),
  ),
});

export type Overview = z.infer<typeof overviewSchema>;

const settingsSchema = z.object({
  due_weekday: z.number(),
  due_day: z.string(),
  reminders: z.boolean(),
});

export interface NoteQuery {
  view?: "mine" | "review";
  status?: string;
  week?: string;
  page?: string;
  q?: string;
}

export const noteKeys = {
  all: ["school", "lesson-notes"] as const,
  options: (term?: string) => ["school", "lesson-notes", "options", term ?? ""] as const,
  list: (query: NoteQuery) => ["school", "lesson-notes", "list", query] as const,
  one: (id: string) => ["school", "lesson-notes", "one", id] as const,
  overview: (week: string) => ["school", "lesson-notes", "overview", week] as const,
};

export function useNoteOptions(term?: string) {
  return useQuery({
    queryKey: noteKeys.options(term),
    queryFn: ({ signal }) =>
      api.get("v1/lesson-notes/options/", {
        query: { term: term || undefined },
        schema: optionsSchema,
        signal,
      }),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useNotes(query: NoteQuery, enabled = true) {
  return useQuery({
    queryKey: noteKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/lesson-notes/", {
        query: { ...query },
        schema: paginated(noteSchema),
        signal,
      }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useNote(id: string) {
  return useQuery({
    queryKey: noteKeys.one(id),
    queryFn: ({ signal }) => api.get(`v1/lesson-notes/${id}/`, { schema: fullNoteSchema, signal }),
    retry: false,
  });
}

export function useOverview(week: string, enabled: boolean) {
  return useQuery({
    queryKey: noteKeys.overview(week),
    queryFn: ({ signal }) =>
      api.get("v1/lesson-notes/overview/", { query: { week }, schema: overviewSchema, signal }),
    enabled: enabled && week !== "",
    placeholderData: keepPreviousData,
  });
}

function useAfter() {
  const client = useQueryClient();
  return (note?: Note) => {
    if (note) client.setQueryData(noteKeys.one(note.id), note);
    void client.invalidateQueries({ queryKey: noteKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "notifications"] });
  };
}

export function useSaveNote() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/lesson-notes/${id}/`, body, { schema: fullNoteSchema })
        : api.post("v1/lesson-notes/", body, { schema: fullNoteSchema }),
    onSuccess: (note) => after(note),
  });
}

export function useNoteAction() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: "submit" | "approve" | "return" | "copy";
      body?: Record<string, unknown>;
    }) => api.post(`v1/lesson-notes/${id}/${action}/`, body ?? {}, { schema: fullNoteSchema }),
    onSuccess: (note) => after(note),
  });
}

export function useDeleteNote() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/lesson-notes/${id}/`),
    onSuccess: () => after(),
  });
}

export function useSaveNoteSettings() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: { due_weekday: number; reminders: boolean }) =>
      api.put("v1/lesson-notes/settings/", body, { schema: settingsSchema }),
    onSuccess: () => after(),
  });
}
