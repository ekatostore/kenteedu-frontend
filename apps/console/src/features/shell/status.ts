"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { useSession } from "@/features/auth/session";
import { api, CONSOLE } from "@/lib/api";

const REFRESH_MS = 60_000;

const summarySchema = z.object({ counts: z.object({ new: z.number() }) });
const unreadSchema = z.object({ unread_count: z.number() });
const readySchema = z.object({ status: z.string() });
const sendersSchema = z.object({ counts: z.object({ pending: z.number(), paused: z.number() }) });

export function useBadges(): Record<
  "newRequests" | "unreadNotifications" | "pendingSenderIds",
  number | undefined
> {
  const { can } = useSession();
  const requests = useQuery({
    queryKey: ["console", "badges", "requests"],
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/onboarding/requests/summary/`, { schema: summarySchema, signal }),
    enabled: can("onboarding.view"),
    refetchInterval: REFRESH_MS,
  });
  const notifications = useQuery({
    queryKey: ["console", "badges", "notifications"],
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/notifications/`, {
        query: { filter: "unread", page_size: 1 },
        schema: unreadSchema,
        signal,
      }),
    refetchInterval: REFRESH_MS,
  });
  const senders = useQuery({
    queryKey: ["console", "badges", "sender-ids"],
    queryFn: ({ signal }) =>
      api.get(`${CONSOLE}/sender-ids/summary/`, { schema: sendersSchema, signal }),
    enabled: can("schools.view"),
    refetchInterval: REFRESH_MS,
  });
  const waiting = senders.data
    ? senders.data.counts.pending + senders.data.counts.paused
    : undefined;
  return {
    newRequests: requests.data?.counts.new,
    unreadNotifications: notifications.data?.unread_count,
    pendingSenderIds: waiting,
  };
}

export function useApiHealth(): "ok" | "down" | "checking" {
  const ready = useQuery({
    queryKey: ["console", "health"],
    queryFn: ({ signal }) => api.get("health/ready/", { schema: readySchema, signal }),
    refetchInterval: REFRESH_MS,
    retry: 1,
  });
  if (ready.isPending) return "checking";
  return ready.data?.status === "ok" ? "ok" : "down";
}
