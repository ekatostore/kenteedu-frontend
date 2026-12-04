"use client";

import { paginated, type QueryParams } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { studentRowSchema } from "@/features/students/api";
import { api } from "@/lib/api";

/** Parents & guardians (05/06, 05/11): backend apps/people/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const guardianSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  initials: text,
  phone: text,
  email: text,
  occupation: text,
  address: text,
  portal: z.object({ status: z.string(), label: text }),
  children: z.array(z.object({ id: z.string(), name: z.string(), relationship: text })),
});

export type Guardian = z.infer<typeof guardianSchema>;

const statsSchema = z.object({
  guardians: z.number(),
  portal_active: z.number(),
  invited: z.number(),
  not_invited: z.number(),
});

const inviteSchema = z.object({
  invited: z.number(),
  results: z.array(z.object({ id: z.string(), ok: z.boolean(), error: text.optional() })),
});

export type InviteResult = z.infer<typeof inviteSchema>;

export const guardianKeys = {
  all: ["school", "guardians"] as const,
  list: (query: QueryParams) => ["school", "guardians", "list", query] as const,
  stats: ["school", "guardians", "stats"] as const,
};

export function useGuardians(query: QueryParams) {
  return useQuery({
    queryKey: guardianKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/guardians/", { query, schema: paginated(guardianSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useGuardianStats() {
  return useQuery({
    queryKey: guardianKeys.stats,
    queryFn: ({ signal }) => api.get("v1/guardians/stats/", { schema: statsSchema, signal }),
  });
}

function useRefreshGuardians() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: guardianKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "students"] });
  };
}

export function useAddGuardian() {
  const refresh = useRefreshGuardians();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/guardians/", body, { schema: guardianSchema }),
    onSuccess: refresh,
  });
}

export function useUpdateGuardian() {
  const refresh = useRefreshGuardians();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api.patch(`v1/guardians/${id}/`, body, { schema: guardianSchema }),
    onSuccess: refresh,
  });
}

export function useInviteGuardians() {
  const refresh = useRefreshGuardians();
  return useMutation({
    mutationFn: (ids: string[]) =>
      api.post("v1/guardians/invite/", { guardians: ids }, { schema: inviteSchema }),
    onSuccess: refresh,
  });
}

/** Link an existing guardian to one more student (from the guardians list). */
export function useLinkToStudent() {
  const refresh = useRefreshGuardians();
  return useMutation({
    mutationFn: ({ student, ...body }: { student: string } & Record<string, unknown>) =>
      api.post(`v1/students/${student}/guardians/`, body),
    onSuccess: refresh,
  });
}

/** Find active students to link (05/11 and "Link to a student"). */
export function useStudentSearch(q: string) {
  return useQuery({
    queryKey: ["school", "guardians", "student-search", q] as const,
    queryFn: ({ signal }) =>
      api.get("v1/students/", {
        query: { q, page_size: 8 },
        schema: paginated(studentRowSchema),
        signal,
      }),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}
