"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { useLiveConnected } from "@/features/live/live-provider";
import { api } from "@/lib/api";

/** Notifications (07/03): backend apps/communication/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const countsSchema = z.object({
  total: z.number(),
  by_category: z.record(z.string(), z.number()),
});

export type UnreadCounts = z.infer<typeof countsSchema>;

const notificationSchema = z.object({
  id: z.string(),
  event: z.string(),
  category: z.string(),
  title: z.string(),
  body: text,
  link: text,
  action_label: text,
  created_at: z.string(),
  read: z.boolean(),
});

export type Notification = z.infer<typeof notificationSchema>;

const listSchema = paginated(notificationSchema).extend({ unread: countsSchema });

const preferenceSchema = z.object({
  event: z.string(),
  label: z.string(),
  category: z.string(),
  category_label: text,
  in_app: z.boolean(),
  sms: z.boolean(),
  email: z.boolean(),
  /** Phone notifications to the installed app (P1); older APIs leave it out. */
  push: z.boolean().default(false),
  locked: z.array(z.string()),
});

export type Preference = z.infer<typeof preferenceSchema>;

const preferencesSchema = z.object({ results: z.array(preferenceSchema) });

export const notificationKeys = {
  all: ["school", "notifications"] as const,
  list: (query: Record<string, string | undefined>) =>
    ["school", "notifications", "list", query] as const,
  counts: ["school", "notifications", "counts"] as const,
  preferences: ["school", "notifications", "preferences"] as const,
};

export function useNotifications(query: { filter?: string; category?: string; page?: string }) {
  return useQuery({
    queryKey: notificationKeys.list(query),
    queryFn: ({ signal }) => api.get("v1/notifications/", { query, schema: listSchema, signal }),
    placeholderData: keepPreviousData,
  });
}

/** The bell's red dot and the Messages badge, checked every minute. */
export function useUnreadCounts() {
  const live = useLiveConnected();
  return useQuery({
    queryKey: notificationKeys.counts,
    queryFn: ({ signal }) =>
      api.get("v1/notifications/counts/", {
        schema: countsSchema.extend({
          messages: z.number().nullable(),
          // C1: families' first messages waiting for this member of staff.
          message_requests: z.number().nullish(),
        }),
        signal,
      }),
    refetchInterval: live ? 300_000 : 60_000,
    retry: false,
  });
}

function useAfterRead() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: notificationKeys.all });
}

export function useMarkRead() {
  const after = useAfterRead();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`v1/notifications/${id}/read/`, undefined, { schema: countsSchema }),
    onSuccess: after,
  });
}

export function useMarkAllRead() {
  const after = useAfterRead();
  return useMutation({
    mutationFn: () =>
      api.post("v1/notifications/read-all/", undefined, {
        schema: countsSchema.extend({ marked_read: z.number() }),
      }),
    onSuccess: after,
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences,
    queryFn: ({ signal }) =>
      api.get("v1/notifications/preferences/", { schema: preferencesSchema, signal }),
  });
}

export function useSavePreferences() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (preferences: Pick<Preference, "event" | "in_app" | "sms" | "email" | "push">[]) =>
      api.put("v1/notifications/preferences/", { preferences }, { schema: preferencesSchema }),
    onSuccess: (data) => client.setQueryData(notificationKeys.preferences, data),
  });
}
