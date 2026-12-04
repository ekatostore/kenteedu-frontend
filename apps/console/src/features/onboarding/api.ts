"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

import { STAGES, type Stage, type StageFilter } from "./stages";

const BASE = `${CONSOLE}/onboarding`;

/** Blank and missing text both become "" so the page never has to check for null. */
const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const amount = z.union([z.string(), z.number()]).transform(String);

const stage = z.enum(STAGES);

export const personSchema = z.object({ id: z.string().nullable(), full_name: z.string() });
export type Person = z.infer<typeof personSchema>;

const requestItemSchema = z.object({
  id: z.string(),
  reference: z.string(),
  school_name: z.string(),
  city: text,
  region: text,
  contact_name: z.string(),
  contact_role_label: text,
  student_band: text,
  student_band_label: text,
  plan: text,
  plan_label: text,
  received_at: z.string(),
  stage,
  stage_label: z.string(),
  owner: personSchema.nullable(),
});

export type RequestItem = z.infer<typeof requestItemSchema>;

export const demoSchema = z.object({
  id: z.string(),
  method: z.enum(["phone", "online", "visit"]),
  method_label: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  duration_minutes: z.number(),
  host: personSchema.nullable(),
  meeting_link: text,
  status: z.string(),
  status_label: z.string(),
  school_notified: z.boolean(),
});

export type Demo = z.infer<typeof demoSchema>;

export const requestDetailSchema = requestItemSchema.extend({
  school_type_label: text,
  campuses_label: text,
  website: text,
  contact_phone: text,
  contact_phone_display: text,
  contact_email: text,
  whatsapp_ok: z.boolean(),
  optional_module_labels: z.array(z.string()),
  current_system_label: text,
  start_term_label: text,
  contact_method: text,
  contact_method_label: text,
  preferred_date: z.string().nullable(),
  preferred_time: text,
  preferred_time_label: text,
  notes: text,
  decline_reason: text,
  next_stages: z.array(z.object({ stage, label: z.string() })),
  pipeline: z.array(
    z.object({
      stage,
      label: z.string(),
      reached_at: z.string().nullable(),
      current: z.boolean(),
    }),
  ),
  estimates: z.array(
    z.object({
      plan: z.string(),
      students: z.number(),
      price_per_student: amount,
      per: z.string(),
      total: amount,
      sentence: z.string(),
    }),
  ),
  demos: z.array(demoSchema),
  updated_at: z.string(),
});

export type RequestDetail = z.infer<typeof requestDetailSchema>;

const summarySchema = z.object({
  counts: z.record(z.string(), z.number()),
  new_since_last_seen: z.number(),
  in_progress: z.number(),
  approved_this_month: z.number(),
  average_days_to_live: z.number().nullable(),
  team: z.array(personSchema),
});

export type RequestSummary = z.infer<typeof summarySchema>;

const activitySchema = z.array(
  z.object({
    id: z.number(),
    occurred_at: z.string(),
    action: z.string(),
    action_label: z.string(),
    who: z.string(),
    summary: text,
  }),
);

export type ActivityItem = z.infer<typeof activitySchema>[number];

const noteSchema = z.object({
  id: z.string(),
  body: z.string(),
  author: personSchema.nullable(),
  created_at: z.string(),
});

export type Note = z.infer<typeof noteSchema>;

const hostsSchema = z.object({
  date: z.string(),
  hosts: z.array(
    personSchema.extend({
      role_label: z.string(),
      booked: z.array(z.object({ starts_at: z.string(), ends_at: z.string() })),
    }),
  ),
});

export type Host = z.infer<typeof hostsSchema>["hosts"][number];

// --- queries -----------------------------------------------------------------------------------

export interface RequestFilters {
  stage: StageFilter;
  /** "" anyone, "me", "none", or a team member's id. */
  owner: string;
  q: string;
  page: number;
}

export const PAGE_SIZE = 20;

export const onboardingKeys = {
  all: ["console", "onboarding"] as const,
  list: (filters: RequestFilters) => ["console", "onboarding", "list", filters] as const,
  summary: ["console", "onboarding", "summary"] as const,
  request: (id: string) => ["console", "onboarding", "request", id] as const,
  activity: (id: string) => ["console", "onboarding", "request", id, "activity"] as const,
  notes: (id: string) => ["console", "onboarding", "request", id, "notes"] as const,
  hosts: (date: string) => ["console", "onboarding", "hosts", date] as const,
};

/** The query string the list and the export share. */
export function filterQuery(filters: Omit<RequestFilters, "page">) {
  return {
    stage: filters.stage === "all" ? undefined : filters.stage,
    owner: filters.owner || undefined,
    q: filters.q.trim() || undefined,
  };
}

export function useRequests(filters: RequestFilters) {
  return useQuery({
    queryKey: onboardingKeys.list(filters),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/requests/`, {
        query: { ...filterQuery(filters), page: filters.page, page_size: PAGE_SIZE },
        schema: paginated(requestItemSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useRequestSummary() {
  return useQuery({
    queryKey: onboardingKeys.summary,
    queryFn: ({ signal }) =>
      api.get(`${BASE}/requests/summary/`, { schema: summarySchema, signal }),
    refetchInterval: 60_000,
  });
}

export function useRequest(id: string) {
  return useQuery({
    queryKey: onboardingKeys.request(id),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/requests/${id}/`, { schema: requestDetailSchema, signal }),
  });
}

export function useActivity(id: string) {
  return useQuery({
    queryKey: onboardingKeys.activity(id),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/requests/${id}/activity/`, { schema: activitySchema, signal }),
  });
}

export function useNotes(id: string) {
  return useQuery({
    queryKey: onboardingKeys.notes(id),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/requests/${id}/notes/`, { schema: z.array(noteSchema), signal }),
  });
}

export function useHosts(date: string, enabled: boolean) {
  return useQuery({
    queryKey: onboardingKeys.hosts(date),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/hosts/`, { query: { date }, schema: hostsSchema, signal }),
    enabled: enabled && /^\d{4}-\d{2}-\d{2}$/.test(date),
    staleTime: 15_000,
  });
}

// --- changes -----------------------------------------------------------------------------------

/** After any change: the request itself is set from the answer, everything around it reloads. */
function useAfterChange(id: string) {
  const client = useQueryClient();
  return (detail?: RequestDetail) => {
    if (detail) client.setQueryData(onboardingKeys.request(id), detail);
    void client.invalidateQueries({ queryKey: onboardingKeys.request(id) });
    void client.invalidateQueries({ queryKey: [...onboardingKeys.all, "list"] });
    void client.invalidateQueries({ queryKey: onboardingKeys.summary });
    void client.invalidateQueries({ queryKey: ["console", "badges"] });
  };
}

export function useAssign(id: string) {
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: (owner: string | null) =>
      api.post(`${BASE}/requests/${id}/assign/`, { owner }, { schema: requestDetailSchema }),
    onSuccess: after,
  });
}

export interface TransitionInput {
  to: Stage;
  /** The stage on screen; the API answers 409 stage_changed if someone moved it since. */
  expected: Stage;
  reason?: string;
}

export function useTransition(id: string) {
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: ({ to, expected, reason }: TransitionInput) =>
      api.post(
        `${BASE}/requests/${id}/transition/`,
        { to, expected_stage: expected, reason: reason ?? "" },
        { schema: requestDetailSchema },
      ),
    onSuccess: after,
    // A 409 means the page is out of date: reload it either way.
    onError: () => after(),
  });
}

export function useAddNote(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      api.post(`${BASE}/requests/${id}/notes/`, { body }, { schema: noteSchema }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: onboardingKeys.notes(id) });
      void client.invalidateQueries({ queryKey: onboardingKeys.activity(id) });
    },
  });
}

export interface DemoInput {
  method: Demo["method"];
  date: string;
  start_time: string;
  duration_minutes: number;
  host: string;
  meeting_link: string;
  notify_school: boolean;
  move_to_demo_booked: boolean;
}

export function useScheduleDemo(id: string) {
  const client = useQueryClient();
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: (input: DemoInput) =>
      api.post(`${BASE}/requests/${id}/demos/`, input, { schema: demoSchema }),
    onSuccess: () => {
      after();
      void client.invalidateQueries({ queryKey: [...onboardingKeys.all, "hosts"] });
    },
    onError: () => {
      // Someone else may have taken the slot: show the host's day as it is now.
      void client.invalidateQueries({ queryKey: [...onboardingKeys.all, "hosts"] });
    },
  });
}

export function useCancelDemo(id: string) {
  const client = useQueryClient();
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: (demoId: string) =>
      api.post(`${BASE}/demos/${demoId}/cancel/`, undefined, { schema: demoSchema }),
    onSuccess: () => {
      after();
      void client.invalidateQueries({ queryKey: [...onboardingKeys.all, "hosts"] });
    },
  });
}

/** "I've looked at the list": resets "N new requests since you last looked". */
export function markRequestsSeen(): Promise<unknown> {
  return api.post(`${BASE}/requests/mark-seen/`);
}

export const exportPath = `${BASE}/requests/export/`;
