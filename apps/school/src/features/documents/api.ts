"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, buildUrl } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** Documents: backend apps/documents/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });
const choice = z.object({ value: z.string(), label: z.string() });

export const documentSchema = z.object({
  id: z.string(),
  owner: z.enum(["library", "student", "staff"]),
  student: ref.nullable(),
  staff: ref.nullable(),
  folder: ref.nullable(),
  title: z.string(),
  category: z.string(),
  category_label: text,
  audience: z.string(),
  audience_label: text,
  shared_with_family: z.boolean(),
  notes: text,
  expires_on: z.string().nullable(),
  status: z.enum(["accepted", "waiting", "rejected"]),
  status_label: text,
  review_note: text,
  filename: z.string(),
  content_type: z.string(),
  size: z.number(),
  uploaded_by: text,
  uploaded_at: z.string(),
  can_change: z.boolean(),
});

export type Document = z.infer<typeof documentSchema>;

const folderSchema = z.object({ id: z.string(), name: z.string(), documents: z.number() });

export type Folder = z.infer<typeof folderSchema>;

const optionsSchema = z.object({
  manages: z.boolean(),
  sees_students: z.boolean(),
  keeps_staff_files: z.boolean(),
  can_upload_staff: z.boolean(),
  family: z.boolean(),
  parent_upload: z.boolean(),
  storage_on: z.boolean(),
  max_mb: z.number(),
  summary: z
    .object({
      library: z.number(),
      waiting: z.number(),
      expiring: z.number(),
      expired: z.number(),
    })
    .nullable(),
  folders: z.array(folderSchema),
  categories: z.object({
    library: z.array(choice),
    student: z.array(choice),
    staff: z.array(choice),
  }),
  my_staff: z.object({ id: z.string(), full_name: z.string() }).nullable(),
  children: z.array(z.object({ id: z.string(), full_name: z.string() })),
});

export type DocumentOptions = z.infer<typeof optionsSchema>;

type Query = Record<string, string | undefined>;

export const documentKeys = {
  all: ["school", "documents"] as const,
  options: ["school", "documents", "options"] as const,
  list: (query: Query) => ["school", "documents", "list", query] as const,
};

export function useDocumentOptions() {
  return useQuery({
    queryKey: documentKeys.options,
    queryFn: ({ signal }) => api.get("v1/documents/options/", { schema: optionsSchema, signal }),
  });
}

export function useDocuments(query: Query, enabled = true) {
  return useQuery({
    queryKey: documentKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/documents/", { query, schema: paginated(documentSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Where the browser goes to download (or, with view, open) a document. */
export function downloadUrl(id: string, view = false): string {
  return `${buildUrl(`v1/documents/${id}/download/`)}${view ? "?view=1" : ""}`;
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: documentKeys.all });
}

export function useUploadDocument() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ file, fields }: { file: File; fields: Record<string, string> }) => {
      const form = new FormData();
      form.set("file", file);
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      return postForm("v1/documents/", form, documentSchema);
    },
    onSuccess: after,
  });
}

export function useUpdateDocument() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.patch(`v1/documents/${id}/`, body, { schema: documentSchema }),
    onSuccess: after,
  });
}

export function useDeleteDocument() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/documents/${id}/`),
    onSuccess: after,
  });
}

export function useReviewDocument() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      note,
    }: {
      id: string;
      decision: "accept" | "reject";
      note: string;
    }) => api.post(`v1/documents/${id}/review/`, { decision, note }, { schema: documentSchema }),
    onSuccess: after,
  });
}

export function useSaveFolder() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, name }: { id?: string; name: string }) =>
      id
        ? api.patch(`v1/documents/folders/${id}/`, { name }, { schema: folderSchema })
        : api.post("v1/documents/folders/", { name }, { schema: folderSchema }),
    onSuccess: after,
  });
}

export function useDeleteFolder() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/documents/folders/${id}/`),
    onSuccess: after,
  });
}
