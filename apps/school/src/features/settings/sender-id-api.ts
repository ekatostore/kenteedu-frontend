"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

import { extrasKeys } from "./extras-api";

const BASE = "v1/settings/integrations/sms-sender/";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  status_label: z.string(),
  purpose: text,
  asked_at: z.string(),
  asked_by: text,
  decided_at: z.string().nullable(),
  note: text,
  paused: z.boolean(),
  paused_at: z.string().nullable(),
});

const overviewSchema = z.object({
  in_use: text,
  platform_sender: text,
  own: itemSchema.nullable(),
  request: itemSchema.nullable(),
  declined: itemSchema.nullable(),
  suggestion: text,
  min_length: z.number(),
  max_length: z.number(),
});

export type SenderIdOverview = z.infer<typeof overviewSchema>;
export type SenderIdItem = z.infer<typeof itemSchema>;

export const senderIdKey = [...extrasKeys.integrations, "sms-sender"] as const;

export function useSenderId() {
  return useQuery({
    queryKey: senderIdKey,
    queryFn: ({ signal }) => api.get(BASE, { schema: overviewSchema, signal }),
  });
}

function useSenderChange<T>(send: (input: T) => Promise<SenderIdOverview>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (overview) => {
      client.setQueryData(senderIdKey, overview);
      void client.invalidateQueries({ queryKey: extrasKeys.integrations });
      void client.invalidateQueries({ queryKey: extrasKeys.audit });
    },
  });
}

export function useAskSenderId() {
  return useSenderChange((input: { name: string; purpose: string }) =>
    api.post(BASE, input, { schema: overviewSchema }),
  );
}

export function useWithdrawSenderId() {
  return useSenderChange(() => api.delete(`${BASE}request/`, { schema: overviewSchema }));
}

export function useStopSenderId() {
  return useSenderChange(() => api.delete(`${BASE}current/`, { schema: overviewSchema }));
}
