"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Library: backend apps/library/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

export const copySchema = z.object({
  id: z.string(),
  accession_number: z.string(),
  status: z.string(),
  status_label: text,
  condition: text,
  acquired_on: z.string().nullable(),
});

export type Copy = z.infer<typeof copySchema>;

export const loanSchema = z.object({
  id: z.string(),
  copy: z.object({
    id: z.string(),
    accession_number: z.string(),
    book: z.object({ id: z.string(), title: z.string() }),
  }),
  borrower: z.object({
    kind: z.string(),
    id: z.string(),
    full_name: z.string(),
    detail: text,
  }),
  borrowed_on: z.string(),
  due_on: z.string(),
  returned_on: z.string().nullable(),
  outcome: z.string(),
  outcome_label: text,
  overdue: z.boolean(),
  days_late: z.number(),
  renewals: z.number(),
  note: text,
  charge: z.string().nullable(),
  charged_on_invoice: text,
});

export type Loan = z.infer<typeof loanSchema>;

export const bookSchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: text,
  isbn: text,
  publisher: text,
  year: z.number().nullable(),
  category: text,
  subject: ref.nullable(),
  shelf: text,
  notes: text,
  copies: z.number(),
  available: z.number(),
  copy_list: z.array(copySchema).optional(),
  out: z.array(loanSchema).optional(),
  history: z.array(loanSchema).optional(),
});

export type Book = z.infer<typeof bookSchema>;

const settingsSchema = z.object({
  student_limit: z.number(),
  student_days: z.number(),
  staff_limit: z.number(),
  staff_days: z.number(),
  reminders: z.boolean(),
  prefix: text,
  next_number: text,
});

export type LibrarySettings = z.infer<typeof settingsSchema>;

const overviewSchema = z.object({
  desk: z.boolean(),
  summary: z.object({
    titles: z.number(),
    copies: z.number(),
    available: z.number(),
    on_loan: z.number(),
    overdue: z.number(),
    lost: z.number(),
  }),
  categories: z.array(z.string()),
  settings: settingsSchema,
});

export type LibraryOverview = z.infer<typeof overviewSchema>;

export const borrowerSchema = z.object({
  kind: z.string(),
  id: z.string(),
  full_name: z.string(),
  detail: text,
  on_loan: z.number(),
  overdue: z.number(),
  limit: z.number(),
});

export type Borrower = z.infer<typeof borrowerSchema>;

const foundCopySchema = copySchema.extend({
  book: z.object({ id: z.string(), title: z.string() }),
  loan: loanSchema.nullable(),
});

export const libraryKeys = {
  all: ["school", "library"] as const,
  overview: ["school", "library", "overview"] as const,
  books: (query: Record<string, string | undefined>) =>
    ["school", "library", "books", query] as const,
  book: (id: string) => ["school", "library", "book", id] as const,
  loans: (query: Record<string, string | undefined>) =>
    ["school", "library", "loans", query] as const,
  borrowers: (q: string) => ["school", "library", "borrowers", q] as const,
};

export function useLibrary() {
  return useQuery({
    queryKey: libraryKeys.overview,
    queryFn: ({ signal }) => api.get("v1/library/", { schema: overviewSchema, signal }),
  });
}

export function useBooks(query: Record<string, string | undefined>) {
  return useQuery({
    queryKey: libraryKeys.books(query),
    queryFn: ({ signal }) =>
      api.get("v1/library/books/", { query, schema: paginated(bookSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useBook(id: string) {
  return useQuery({
    queryKey: libraryKeys.book(id),
    queryFn: ({ signal }) => api.get(`v1/library/books/${id}/`, { schema: bookSchema, signal }),
    retry: false,
  });
}

export function useLoans(query: Record<string, string | undefined>, enabled = true) {
  return useQuery({
    queryKey: libraryKeys.loans(query),
    queryFn: ({ signal }) =>
      api.get("v1/library/loans/", { query, schema: paginated(loanSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBorrowers(q: string) {
  return useQuery({
    queryKey: libraryKeys.borrowers(q),
    queryFn: ({ signal }) =>
      api.get("v1/library/borrowers/", {
        query: { q },
        schema: z.object({ results: z.array(borrowerSchema) }),
        signal,
      }),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

/** The desk's scanner: a copy by its number, with its loan if it's out. */
export function findCopy(number: string) {
  return api.get("v1/library/copies/find/", { query: { number }, schema: foundCopySchema });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: libraryKeys.all });
}

export function useSaveBook() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/library/books/${id}/`, body, { schema: bookSchema })
        : api.post("v1/library/books/", body, { schema: bookSchema }),
    onSuccess: after,
  });
}

export function useDeleteBook() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/library/books/${id}/`),
    onSuccess: after,
  });
}

export function useAddCopies(bookId: string) {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: { copies?: number; numbers?: string[] }) =>
      api.post(`v1/library/books/${bookId}/copies/`, body, {
        schema: z.object({ added: z.array(copySchema) }),
      }),
    onSuccess: after,
  });
}

export function useChangeCopy() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status?: string; condition?: string } }) =>
      api.patch(`v1/library/copies/${id}/`, body, { schema: copySchema }),
    onSuccess: after,
  });
}

export function useLend() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/library/loans/", body, {
        schema: z.object({ results: z.array(loanSchema) }),
      }),
    onSuccess: after,
  });
}

export function useLoanAction() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: "return" | "renew" | "lost";
      body?: Record<string, unknown>;
    }) => api.post(`v1/library/loans/${id}/${action}/`, body ?? {}, { schema: loanSchema }),
    onSuccess: after,
  });
}

export function useSaveLibrarySettings() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Omit<LibrarySettings, "next_number">) =>
      api.put("v1/library/settings/", body, { schema: settingsSchema }),
    onSuccess: after,
  });
}
