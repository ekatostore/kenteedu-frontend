"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** Import students from Excel or CSV (05/07): backend apps/people/services/imports.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const importSchema = z.object({
  id: z.string(),
  filename: z.string(),
  status: z.string(),
  rows: z.number(),
  ready: z.number(),
  need_fix: z.number(),
  new_guardians: z.number(),
  missing_columns: z.array(z.string()),
  columns: z.array(
    z.object({
      index: z.number(),
      header: text,
      example: text,
      field: text,
      status: z.string(),
      rows_to_check: z.number(),
    }),
  ),
  rows_to_fix: z.array(
    z.object({
      row: z.number(),
      problem: z.string(),
      problems: z.array(z.string()),
      value: text,
      duplicate_of: text,
      columns: z.array(z.number()),
    }),
  ),
  fields: z.array(z.object({ key: z.string(), label: z.string() })),
  result: z
    .object({
      imported: z.number().optional(),
      skipped: z.array(z.object({ row: z.number(), problem: z.string() })).optional(),
      finished_at: text.optional(),
      error: text.optional(),
    })
    .nullish(),
});

export type StudentImport = z.infer<typeof importSchema>;
export type RowToFix = StudentImport["rows_to_fix"][number];

export const importKeys = {
  job: (id: string) => ["school", "students", "import", id] as const,
};

/** The import, checked again every 2 seconds while the job runs. */
export function useImport(id: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: importKeys.job(id),
    queryFn: async ({ signal }) => {
      const before = client.getQueryData<StudentImport>(importKeys.job(id));
      const job = await api.get(`v1/students/import/${id}/`, { schema: importSchema, signal });
      // The job just finished: lists, counts and classes now include the new students.
      if (before?.status === "importing" && job.status !== "importing") {
        void client.invalidateQueries({
          queryKey: ["school", "students"],
          predicate: (query) => query.queryKey[2] !== "import",
        });
        void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
      }
      return job;
    },
    enabled: id !== "",
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "importing" ? 2000 : false),
  });
}

export function useUploadImport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("file", file);
      return postForm("v1/students/import/", form, importSchema);
    },
    onSuccess: (job) => client.setQueryData(importKeys.job(job.id), job),
  });
}

function useImportChange<T>(id: string, send: (body: T) => Promise<StudentImport>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (job) => client.setQueryData(importKeys.job(id), job),
  });
}

export function useSetMapping(id: string) {
  return useImportChange(id, (mapping: string[]) =>
    api.put(`v1/students/import/${id}/`, { mapping }, { schema: importSchema }),
  );
}

export interface ImportFix {
  fixes?: { row: number; column: number; value: string }[];
  skip_rows?: number[];
}

export function useFixRows(id: string) {
  return useImportChange(id, (body: ImportFix) =>
    api.post(`v1/students/import/${id}/`, body, { schema: importSchema }),
  );
}

export function useRunImport(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`v1/students/import/${id}/run/`, {}, { schema: importSchema }),
    onSuccess: (job) => {
      client.setQueryData(importKeys.job(id), job);
    },
  });
}
