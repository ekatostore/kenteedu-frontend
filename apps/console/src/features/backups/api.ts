"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

import type { BackupFilters, RestoreFilters } from "./filters";

export const PAGE_SIZE = 25;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const BACKUP_KINDS = ["scheduled", "manual", "pre_restore", "archive"] as const;
export const BACKUP_STATUSES = ["running", "succeeded", "failed", "deleted"] as const;
export const RESTORE_KINDS = ["restore", "unarchive", "drill"] as const;
export const RESTORE_STATUSES = ["running", "succeeded", "failed", "undone"] as const;

const backupSchema = z.object({
  id: z.string(),
  school: z.object({ id: z.string(), name: z.string(), slug: z.string() }).nullable(),
  database: text,
  kind: z.string(),
  kind_label: z.string(),
  status: z.string(),
  status_label: z.string(),
  started_at: z.string(),
  finished_at: z.string().nullable(),
  size_bytes: z.number().nullable(),
  database_size_bytes: z.number().nullable(),
  tables: z.number().nullable(),
  rows: z.number().nullable(),
  release: text,
  verified_at: z.string().nullable(),
  error: text,
  requested_by: text,
});

export type Backup = z.infer<typeof backupSchema>;

export const restoreSchema = z.object({
  id: z.string(),
  kind: z.string(),
  kind_label: z.string(),
  status: z.string(),
  status_label: z.string(),
  school: z.object({ id: z.string(), name: z.string() }).nullable(),
  backup: z.object({ id: z.string(), started_at: z.string() }),
  from_database: text,
  to_database: text,
  started_at: z.string(),
  finished_at: z.string().nullable(),
  undo_until: z.string().nullable(),
  can_undo: z.boolean(),
  error: text,
  requested_by: text,
  log: text,
});

export type Restore = z.infer<typeof restoreSchema>;

const statusSchema = z.object({
  configured: z.boolean(),
  storage: text,
  last_night: z.object({
    started_at: z.string().nullable(),
    succeeded: z.number(),
    failed: z.number(),
    running: z.number(),
  }),
  last_drill: restoreSchema.nullable(),
});

export type BackupsStatus = z.infer<typeof statusSchema>;

export const backupKeys = {
  all: ["console", "backups"] as const,
  status: ["console", "backups", "status"] as const,
  list: (filters: BackupFilters, pageSize: number) =>
    ["console", "backups", "list", filters, pageSize] as const,
  restores: (filters: RestoreFilters, pageSize: number) =>
    ["console", "backups", "restores", filters, pageSize] as const,
  restore: (id: string) => ["console", "backups", "restore", id] as const,
};

/** A restore or an archive changes the school, its database and the lists that show them. */
function useRefresh() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: backupKeys.all });
    void client.invalidateQueries({ queryKey: ["console", "schools"] });
    void client.invalidateQueries({ queryKey: ["console", "databases"] });
    void client.invalidateQueries({ queryKey: ["console", "overview"] });
  };
}

const anyRunning = (rows: { status: string }[] | undefined) =>
  rows?.some((row) => row.status === "running") ?? false;

export function useBackupsStatus() {
  return useQuery({
    queryKey: backupKeys.status,
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/backups/status/`, { schema: statusSchema, signal }),
  });
}

export function useBackups(filters: BackupFilters, pageSize = PAGE_SIZE) {
  return useQuery({
    queryKey: backupKeys.list(filters, pageSize),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/backups/`, {
        query: {
          school: filters.school || undefined,
          kind: filters.kind || undefined,
          status: filters.status || undefined,
          page: filters.page,
          page_size: pageSize,
        },
        schema: paginated(backupSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
    // Running backups are checked again until they finish.
    refetchInterval: (query) => (anyRunning(query.state.data?.results) ? 5_000 : false),
  });
}

export function useRestores(filters: RestoreFilters, pageSize = PAGE_SIZE) {
  return useQuery({
    queryKey: backupKeys.restores(filters, pageSize),
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/restores/`, {
        query: {
          school: filters.school || undefined,
          kind: filters.kind || undefined,
          page: filters.page,
          page_size: pageSize,
        },
        schema: paginated(restoreSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (anyRunning(query.state.data?.results) ? 5_000 : false),
  });
}

/**
 * One restore with its log, asked for every 2 seconds while it runs. When it finishes, the
 * school and the lists are refreshed once (not this restore, which would ask again forever).
 */
export function useRestore(id: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: backupKeys.restore(id),
    queryFn: async ({ signal }) => {
      const before = client.getQueryData<Restore>(backupKeys.restore(id));
      const restore = await api.get(`${CONSOLE}/restores/${id}/`, {
        schema: restoreSchema,
        signal,
      });
      if (before?.status === "running" && restore.status !== "running") {
        void client.invalidateQueries({
          queryKey: backupKeys.all,
          predicate: (query) => query.queryKey[2] !== "restore",
        });
        void client.invalidateQueries({ queryKey: ["console", "schools"] });
        void client.invalidateQueries({ queryKey: ["console", "databases"] });
      }
      return restore;
    },
    refetchInterval: (query) => (query.state.data?.status === "running" ? 2_000 : false),
  });
}

export interface RestoreInput {
  confirm_slug: string;
  safety_backup: boolean;
}

export function useRestoreBackup(backupId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: RestoreInput) =>
      api.post(`${CONSOLE}/backups/${backupId}/restore/`, input, { schema: restoreSchema }),
    onSuccess: refresh,
  });
}

export function useUndoRestore(restoreId: string) {
  const refresh = useRefresh();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (confirmSlug: string) =>
      api.post(
        `${CONSOLE}/restores/${restoreId}/undo/`,
        { confirm_slug: confirmSlug },
        { schema: restoreSchema },
      ),
    onSuccess: (restore) => {
      client.setQueryData(backupKeys.restore(restoreId), restore);
      refresh();
    },
  });
}

export function useArchiveSchool(schoolId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (confirmSlug: string) =>
      api.post(`${CONSOLE}/schools/${schoolId}/archive/`, { confirm_slug: confirmSlug }),
    onSuccess: refresh,
  });
}

export function useUnarchiveSchool(schoolId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (confirmSlug: string) =>
      api.post(
        `${CONSOLE}/schools/${schoolId}/unarchive/`,
        { confirm_slug: confirmSlug },
        { schema: restoreSchema },
      ),
    onSuccess: refresh,
  });
}

export function usePurgeSchool(schoolId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (confirmSlug: string) =>
      api.post(
        `${CONSOLE}/schools/${schoolId}/purge/`,
        { confirm_slug: confirmSlug },
        { schema: z.object({ deleted_backups: z.number() }) },
      ),
    onSuccess: refresh,
  });
}
