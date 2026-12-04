"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { DATABASE_STATUSES } from "@/features/schools/api";
import { api, CONSOLE } from "@/lib/api";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const databaseSchema = z.object({
  database: z.string(),
  school: z.string(),
  school_id: z.string(),
  server: z.string(),
  size_bytes: z.number().nullable(),
  schema_version: text,
  up_to_date: z.boolean(),
  status: z.enum(DATABASE_STATUSES),
  status_label: z.string(),
  migrated_at: z.string().nullable(),
  last_backup_at: z.string().nullable(),
});

export type DatabaseRow = z.infer<typeof databaseSchema>;

const databasesSchema = z.object({
  current_release: text,
  backups: text,
  backups_configured: z.boolean(),
  databases: z.array(databaseSchema),
});

const serversSchema = z.array(
  z.object({
    name: z.string(),
    label: z.string(),
    region: text,
    schools: z.number(),
    accepting_new_schools: z.boolean(),
    backups: text,
  }),
);

export type Server = z.infer<typeof serversSchema>[number];

export const rolloutSchema = z.object({
  id: z.string(),
  release: text,
  status: z.enum(["running", "finished"]).catch("finished"),
  started_at: z.string(),
  finished_at: z.string().nullable(),
  started_by: text,
  total: z.number(),
  done: z.number(),
  pending: z.number().default(0),
  succeeded: z.number().default(0),
  failed: z.number().default(0),
  skipped: z.number().default(0),
  failures: z.array(
    z.object({ database: z.string(), school: z.string(), error: text, stays_on: text }),
  ),
});

export type Rollout = z.infer<typeof rolloutSchema>;

export const databaseKeys = {
  list: ["console", "databases", "list"] as const,
  servers: ["console", "databases", "servers"] as const,
  rollout: ["console", "databases", "rollout"] as const,
};

export function useDatabases() {
  return useQuery({
    queryKey: databaseKeys.list,
    queryFn: ({ signal }) => api.get(`${CONSOLE}/databases/`, { schema: databasesSchema, signal }),
    refetchInterval: 30_000,
  });
}

export function useServers() {
  return useQuery({
    queryKey: databaseKeys.servers,
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/databases/servers/`, { schema: serversSchema, signal }),
  });
}

/** The latest rollout, checked every few seconds while it runs. */
export function useLatestRollout() {
  return useQuery({
    queryKey: databaseKeys.rollout,
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/databases/rollouts/latest/`, {
        schema: rolloutSchema.nullable(),
        signal,
      }),
    refetchInterval: (query) => (query.state.data?.status === "running" ? 3_000 : 60_000),
  });
}

function useRefreshDatabases() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["console", "databases"] });
    void client.invalidateQueries({ queryKey: ["console", "schools"] });
  };
}

export function useStartRollout() {
  const client = useQueryClient();
  const refresh = useRefreshDatabases();
  return useMutation({
    mutationFn: () =>
      api.post(`${CONSOLE}/databases/rollouts/`, undefined, { schema: rolloutSchema }),
    onSuccess: (rollout) => {
      client.setQueryData(databaseKeys.rollout, rollout);
      refresh();
    },
  });
}

export function useRetryFailed() {
  const client = useQueryClient();
  const refresh = useRefreshDatabases();
  return useMutation({
    mutationFn: (rolloutId: string) =>
      api.post(`${CONSOLE}/databases/rollouts/${rolloutId}/retry-failed/`, undefined, {
        schema: rolloutSchema,
      }),
    onSuccess: (rollout) => {
      client.setQueryData(databaseKeys.rollout, rollout);
      refresh();
    },
  });
}

/** One school's migration again (the Retry on a failed row). */
export function useMigrateSchool() {
  const client = useQueryClient();
  const refresh = useRefreshDatabases();
  return useMutation({
    mutationFn: (schoolId: string) =>
      api.post(`${CONSOLE}/schools/${schoolId}/run-migration/`, undefined, {
        schema: rolloutSchema,
      }),
    onSuccess: (rollout) => {
      client.setQueryData(databaseKeys.rollout, rollout);
      refresh();
    },
  });
}

export function useBackupAll() {
  const refresh = useRefreshDatabases();
  return useMutation({
    mutationFn: () =>
      api.post(`${CONSOLE}/backups/`, { all: true }, { schema: z.object({ queued: z.number() }) }),
    onSuccess: () => refresh(),
  });
}
