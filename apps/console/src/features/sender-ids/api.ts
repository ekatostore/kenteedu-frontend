"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

const BASE = `${CONSOLE}/sender-ids/`;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const rowSchema = z.object({
  id: z.string(),
  school: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  name: z.string(),
  purpose: text,
  status: z.string(),
  status_label: z.string(),
  asked_by: text,
  asked_by_email: text,
  asked_at: z.string(),
  decided_at: z.string().nullable(),
  decided_by: text,
  note: text,
  paused: z.boolean(),
  paused_at: z.string().nullable(),
  pause_reason: text,
});

const listSchema = z.object({
  results: z.array(rowSchema),
  counts: z.object({
    pending: z.number(),
    approved: z.number(),
    paused: z.number(),
    rejected: z.number(),
  }),
  platform_sender: text,
});

export type SenderIdRow = z.infer<typeof rowSchema>;
export type SenderIdList = z.infer<typeof listSchema>;

export const SENDER_FILTERS = ["pending", "paused", "approved", "rejected", "all"] as const;
export type SenderFilter = (typeof SENDER_FILTERS)[number];

export function senderFilterFrom(value: string | null): SenderFilter {
  return (SENDER_FILTERS as readonly string[]).includes(value ?? "")
    ? (value as SenderFilter)
    : "pending";
}

export const senderIdKeys = {
  all: ["console", "sender-ids"] as const,
  list: (status: SenderFilter, q: string) => ["console", "sender-ids", status, q] as const,
};

export function useSenderIds(status: SenderFilter, q: string) {
  return useQuery({
    queryKey: senderIdKeys.list(status, q),
    queryFn: ({ signal }) => api.get(BASE, { query: { status, q }, schema: listSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

function useDecision<T>(send: (input: T) => Promise<SenderIdRow>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: senderIdKeys.all });
      void client.invalidateQueries({ queryKey: ["console", "badges"] });
    },
  });
}

export function useApproveSenderId() {
  return useDecision((id: string) => api.post(`${BASE}${id}/approve/`, {}, { schema: rowSchema }));
}

export function useRejectSenderId() {
  return useDecision(({ id, note }: { id: string; note: string }) =>
    api.post(`${BASE}${id}/reject/`, { note }, { schema: rowSchema }),
  );
}

export function useResumeSenderId() {
  return useDecision((id: string) => api.post(`${BASE}${id}/resume/`, {}, { schema: rowSchema }));
}
