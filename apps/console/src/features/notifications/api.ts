"use client";

import { paginated } from "@repo/api";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

const BASE = `${CONSOLE}/notifications`;

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const notificationSchema = z.object({
  id: z.string(),
  event: z.string(),
  category: z.string(),
  category_label: text,
  title: z.string(),
  body: text,
  link: text,
  action_label: text,
  created_at: z.string(),
  read_at: z.string().nullable(),
  is_read: z.boolean(),
});

export type Notification = z.infer<typeof notificationSchema>;

const pageSchema = paginated(notificationSchema).extend({
  unread_count: z.number(),
  unread_by_category: z.record(z.string(), z.number()),
});

export type NotificationPage = z.infer<typeof pageSchema>;

/** "all", "unread", or a category ("onboarding", "billing", "databases"). */
export type NotificationFilter = string;

export const CATEGORIES = [
  { value: "onboarding", label: "Onboarding" },
  { value: "billing", label: "Billing" },
  { value: "databases", label: "Databases" },
] as const;

const PAGE_SIZE = 25;

export const notificationKeys = {
  all: ["console", "notifications"] as const,
  list: (filter: NotificationFilter) => ["console", "notifications", "list", filter] as const,
  preferences: ["console", "notifications", "preferences"] as const,
};

export function useNotifications(filter: NotificationFilter) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(filter),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.get(`${BASE}/`, {
        query: {
          filter: filter === "unread" ? "unread" : undefined,
          category: filter === "all" || filter === "unread" ? undefined : filter,
          page: pageParam,
          page_size: PAGE_SIZE,
        },
        schema: pageSchema,
        signal,
      }),
    getNextPageParam: (last) => (last.page < last.total_pages ? last.page + 1 : undefined),
    refetchInterval: 60_000,
  });
}

function useRefreshAll() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: [...notificationKeys.all, "list"] });
    void client.invalidateQueries({ queryKey: ["console", "badges"] });
  };
}

export function useMarkRead() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (id: string) =>
      api.post(`${BASE}/${id}/read/`, undefined, { schema: notificationSchema }),
    onSuccess: refresh,
  });
}

export function useMarkAllRead() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: () =>
      api.post(`${BASE}/read-all/`, undefined, { schema: z.object({ marked_read: z.number() }) }),
    onSuccess: refresh,
  });
}

const preferenceSchema = z.object({
  event: z.string(),
  label: z.string(),
  in_app: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
});

export type Preference = z.infer<typeof preferenceSchema>;

const preferencesSchema = z.object({
  preferences: z.array(preferenceSchema),
  onboarding_audience: z.object({
    rule: text,
    people: z.array(
      z.object({
        id: z.string().nullable(),
        full_name: z.string(),
        role_label: text,
        notified: z.boolean(),
      }),
    ),
    also_email: z.array(z.string()),
    can_edit_also_email: z.boolean(),
  }),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export function usePreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences,
    queryFn: ({ signal }) => api.get(`${BASE}/preferences/`, { schema: preferencesSchema, signal }),
  });
}

export function useSavePreferences() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (preferences: Preference[]) =>
      api.put(
        `${BASE}/preferences/`,
        {
          preferences: preferences.map(({ event, in_app, email, sms }) => ({
            event,
            in_app,
            email,
            sms,
          })),
        },
        { schema: preferencesSchema },
      ),
    onSuccess: (data) => client.setQueryData(notificationKeys.preferences, data),
  });
}

/** The shared inbox that also gets new requests (platform settings, Super Admin only). */
export function useSaveAlsoEmail() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (emails: string[]) =>
      api.patch(`${CONSOLE}/settings/`, { onboarding_alert_emails: emails }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: notificationKeys.preferences });
      void client.invalidateQueries({ queryKey: ["console", "settings"] });
    },
  });
}

/**
 * Where a notification's button goes. Links are console paths ("/onboarding/requests/…");
 * older ones may be full addresses, which are reduced to their path. Anything else: none.
 */
export function consolePath(link: string): string | null {
  if (!link) return null;
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  try {
    const url = new URL(link);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
