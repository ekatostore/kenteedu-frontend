"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Hostel: backend apps/hostel/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

const person = z.object({ id: z.string(), full_name: z.string(), phone: text });

export type Person = z.infer<typeof person>;

export const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  beds: z.number(),
  taken: z.number().nullable(),
});

export type Room = z.infer<typeof roomSchema>;

export const hostelSchema = z.object({
  id: z.string(),
  name: z.string(),
  gender: z.string(),
  gender_label: text,
  master: person.nullable(),
  fee: z.string().nullable(),
  notes: text,
  active: z.boolean(),
  boarders: z.number().nullable(),
  beds: z.number().nullable(),
  on_staff: z.boolean().optional(),
  staff: z.array(person).optional(),
});

export type Hostel = z.infer<typeof hostelSchema>;

const studentSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  admission_number: text,
  class_name: text,
  gender: text,
});

export const boarderSchema = z.object({
  id: z.string(),
  student: studentSchema,
  hostel: ref,
  room: ref.nullable(),
  bed: text,
  starts_on: z.string(),
  ends_on: z.string().nullable(),
});

export type Boarder = z.infer<typeof boarderSchema>;

export const exeatSchema = z.object({
  id: z.string(),
  student: studentSchema,
  hostel: ref,
  kind: z.string(),
  kind_label: text,
  reason: text,
  collected_by: text,
  leaves_at: z.string(),
  due_back_at: z.string(),
  left_at: z.string().nullable(),
  returned_at: z.string().nullable(),
  status: z.enum(["granted", "out", "back", "cancelled"]),
  late: z.boolean(),
});

export type Exeat = z.infer<typeof exeatSchema>;

const overviewSchema = z.object({
  manages: z.boolean(),
  summary: z
    .object({
      hostels: z.number(),
      beds: z.number(),
      boarders: z.number(),
      out: z.number(),
      late: z.number(),
    })
    .nullable(),
  hostels: z.array(hostelSchema),
  staff: z.array(person),
});

export type HostelOverview = z.infer<typeof overviewSchema>;

const detailSchema = hostelSchema.extend({
  rooms: z.array(roomSchema),
  boarder_list: z.array(boarderSchema),
  runs: z.boolean(),
});

export type HostelDetail = z.infer<typeof detailSchema>;

const rollSchema = z.object({
  hostel: hostelSchema,
  date: z.string(),
  submitted_at: z.string().nullable(),
  boarders: z.array(boarderSchema.extend({ status: z.string().nullable(), on_exeat: z.boolean() })),
});

export type RollSheet = z.infer<typeof rollSchema>;

const familySchema = z.object({
  results: z.array(
    boarderSchema.extend({ hostel_detail: hostelSchema, exeats: z.array(exeatSchema) }),
  ),
});

export const hostelKeys = {
  all: ["school", "hostel"] as const,
  overview: ["school", "hostel", "overview"] as const,
  hostel: (id: string) => ["school", "hostel", "hostel", id] as const,
  boarders: (query: Record<string, string | undefined>) =>
    ["school", "hostel", "boarders", query] as const,
  exeats: (query: Record<string, string | undefined>) =>
    ["school", "hostel", "exeats", query] as const,
  roll: (id: string, date: string) => ["school", "hostel", "roll", id, date] as const,
  mine: ["school", "hostel", "mine"] as const,
};

export function useHostels() {
  return useQuery({
    queryKey: hostelKeys.overview,
    queryFn: ({ signal }) => api.get("v1/hostel/", { schema: overviewSchema, signal }),
  });
}

export function useHostel(id: string, enabled = true) {
  return useQuery({
    queryKey: hostelKeys.hostel(id),
    queryFn: ({ signal }) => api.get(`v1/hostel/hostels/${id}/`, { schema: detailSchema, signal }),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useBoarders(query: Record<string, string | undefined>, enabled = true) {
  return useQuery({
    queryKey: hostelKeys.boarders(query),
    queryFn: ({ signal }) =>
      api.get("v1/hostel/boarders/", { query, schema: paginated(boarderSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useExeats(query: Record<string, string | undefined>, enabled = true) {
  return useQuery({
    queryKey: hostelKeys.exeats(query),
    queryFn: ({ signal }) =>
      api.get("v1/hostel/exeats/", { query, schema: paginated(exeatSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRollCall(id: string, date: string) {
  return useQuery({
    queryKey: hostelKeys.roll(id, date),
    queryFn: ({ signal }) =>
      api.get(`v1/hostel/hostels/${id}/roll-call/`, {
        query: { date: date || undefined },
        schema: rollSchema,
        signal,
      }),
    retry: false,
  });
}

export function useMyBoarding(enabled: boolean) {
  return useQuery({
    queryKey: hostelKeys.mine,
    queryFn: ({ signal }) => api.get("v1/hostel/mine/", { schema: familySchema, signal }),
    enabled,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: hostelKeys.all });
}

export function useSaveHostel() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/hostel/hostels/${id}/`, body, { schema: detailSchema })
        : api.post("v1/hostel/hostels/", body, { schema: detailSchema }),
    onSuccess: after,
  });
}

export function useDeleteHostel() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/hostel/hostels/${id}/`),
    onSuccess: after,
  });
}

export function useAddBoarder() {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post("v1/hostel/boarders/", body, { schema: boarderSchema }),
    onSuccess: after,
  });
}

export function useChangeBoarder() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.patch(`v1/hostel/boarders/${id}/`, body, { schema: boarderSchema }),
    onSuccess: after,
  });
}

export function useEndStay() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/hostel/boarders/${id}/`, { schema: boarderSchema }),
    onSuccess: after,
  });
}

export function useSaveExeat() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/hostel/exeats/${id}/`, body, { schema: exeatSchema })
        : api.post("v1/hostel/exeats/", body, { schema: exeatSchema }),
    onSuccess: after,
  });
}

export function useExeatAction() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "left" | "back" | "cancel" }) =>
      api.post(`v1/hostel/exeats/${id}/${action}/`, undefined, { schema: exeatSchema }),
    onSuccess: after,
  });
}

export function useSaveRollCall(id: string) {
  const after = useAfter();
  return useMutation({
    mutationFn: (body: {
      date: string;
      marks: { student: string; status: string }[];
      submit: boolean;
    }) => api.put(`v1/hostel/hostels/${id}/roll-call/`, body, { schema: rollSchema }),
    onSuccess: after,
  });
}
