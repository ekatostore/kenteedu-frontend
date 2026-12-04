"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Settings → Campuses: backend apps/campuses/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const campusSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: text,
  address: text,
  phone: text,
  head: text,
  active: z.boolean(),
  classes: z.number(),
  students: z.number().nullable(),
});

export type Campus = z.infer<typeof campusSchema>;

const listSchema = z.object({
  on: z.boolean(),
  manages: z.boolean(),
  results: z.array(campusSchema),
  unassigned_classes: z.array(z.object({ id: z.string(), name: z.string() })),
});

const personSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  role: z.string(),
  status: z.string(),
  campuses: z.array(z.object({ id: z.string(), name: z.string() })),
  fixed: z.boolean(),
});

export type CampusPerson = z.infer<typeof personSchema>;

export const campusKeys = {
  all: ["school", "campuses"] as const,
  list: ["school", "campuses", "list"] as const,
  access: ["school", "campuses", "access"] as const,
};

export function useCampuses() {
  return useQuery({
    queryKey: campusKeys.list,
    queryFn: ({ signal }) => api.get("v1/campuses/", { schema: listSchema, signal }),
  });
}

export function useCampusAccess(enabled: boolean) {
  return useQuery({
    queryKey: campusKeys.access,
    queryFn: ({ signal }) =>
      api.get("v1/campuses/access/", {
        schema: z.object({ results: z.array(personSchema) }),
        signal,
      }),
    enabled,
  });
}

function useAfter() {
  const client = useQueryClient();
  // The session (/me) carries the switcher's choices, and class lists show campuses.
  return () => void client.invalidateQueries({ queryKey: [] });
}

export function useSaveCampus() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/campuses/${id}/`, body, { schema: campusSchema })
        : api.post("v1/campuses/", body, { schema: campusSchema }),
    onSuccess: after,
  });
}

export function useDeleteCampus() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/campuses/${id}/`),
    onSuccess: after,
  });
}

export function useMoveClasses() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ campus, classes }: { campus: string; classes: string[] }) =>
      api.put(
        `v1/campuses/${campus}/classes/`,
        { classes },
        { schema: z.object({ moved: z.number() }) },
      ),
    onSuccess: after,
  });
}

export function useSetCampusAccess() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, campuses }: { id: string; campuses: string[] }) =>
      api.put(`v1/campuses/access/${id}/`, { campuses }, { schema: personSchema }),
    onSuccess: after,
  });
}
