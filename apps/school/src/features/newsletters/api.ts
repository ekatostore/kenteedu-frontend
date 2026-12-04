"use client";

import { paginated } from "@repo/api";
import { blocksFrom } from "@repo/ui/newsletter";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, apiRequest } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** A school's newsletters to its families and staff: backend apps/newsletters/views.py. */
const BASE = "v1/newsletters";

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const statsSchema = z.object({
  sent: z.number(),
  delivered: z.number(),
  opened: z.number(),
  clicked: z.number(),
  bounced: z.number(),
  complained: z.number(),
  failed: z.number(),
  skipped: z.number(),
  waiting: z.number(),
  unsubscribed: z.number(),
  open_rate: z.number().nullable(),
  click_rate: z.number().nullable(),
});

const person = z.object({ full_name: text }).nullable();

export const audienceSchema = z.object({
  parents: z.boolean().default(false),
  staff: z.boolean().default(false),
  levels: z.array(z.string()).default([]),
  classes: z.array(z.string()).default([]),
  campus: z.string().nullish(),
});

export type Audience = z.infer<typeof audienceSchema>;

const rowSchema = z.object({
  id: z.string(),
  title: z.string(),
  subject: text,
  status: z.string(),
  audience_tags: z.array(z.string()),
  scheduled_for: text,
  started_at: text,
  sent_at: text,
  created_at: text,
  updated_at: text,
  created_by: person,
  sent_by: person,
  recipient_count: z.number(),
  stats: statsSchema.nullable(),
});

export type NewsletterRow = z.infer<typeof rowSchema>;

const imageSchema = z.object({ url: z.string(), width: z.number(), height: z.number() });

const detailSchema = rowSchema.extend({
  preheader: text,
  blocks: z.unknown().transform(blocksFrom),
  audience: z
    .unknown()
    .transform((raw) =>
      audienceSchema
        .catch({ parents: false, staff: false, levels: [], classes: [] })
        .parse(raw ?? {}),
    ),
  editable: z.boolean(),
  top_links: z.array(z.object({ url: z.string(), clicks: z.number() })),
  images: z.record(z.string(), imageSchema),
});

export type Newsletter = z.infer<typeof detailSchema>;

const optionsSchema = z.object({
  sending_on: z.boolean(),
  tracking_on: z.boolean(),
  from: text,
  reply_to: text,
  my_email: text,
  may_send: z.boolean(),
  levels: z.array(z.object({ id: z.string(), name: z.string() })),
  classes: z.array(z.object({ id: z.string(), name: z.string(), level: z.string() })),
  campuses: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  campus_limited: z.boolean().default(false),
});

export type NewsletterOptions = z.infer<typeof optionsSchema>;

const estimateSchema = z.object({
  people: z.number(),
  unsubscribed: z.number(),
  parents: z.number(),
  staff: z.number(),
});

export type Estimate = z.infer<typeof estimateSchema>;

const previewSchema = z.object({ html: z.string(), text: text, from: text, reply_to: text });

const recipientSchema = z.object({
  email: z.string(),
  name: text,
  kind: text,
  label: text,
  status: z.string(),
  status_label: z.string(),
  error: text,
  sent_at: text,
  opened_at: text,
  clicked_at: text,
  opens: z.number(),
  clicks: z.number(),
  unsubscribed_at: text,
});

export type Recipient = z.infer<typeof recipientSchema>;

const unsubscribedSchema = z.object({
  email: z.string(),
  name: text,
  reason: z.string(),
  reason_label: z.string(),
  at: text,
});

export type Unsubscribed = z.infer<typeof unsubscribedSchema>;

const uploadedSchema = z.object({
  id: z.string(),
  url: z.string(),
  width: z.number(),
  height: z.number(),
});

export const newsletterKeys = {
  all: ["school", "newsletters"] as const,
  list: (query: Record<string, string | undefined>) =>
    ["school", "newsletters", "list", query] as const,
  one: (id: string) => ["school", "newsletters", "one", id] as const,
  options: ["school", "newsletters", "options"] as const,
  estimate: (audience: Audience) => ["school", "newsletters", "estimate", audience] as const,
  preview: (body: PreviewBody) => ["school", "newsletters", "preview", body] as const,
  recipients: (id: string, query: Record<string, string | undefined>) =>
    ["school", "newsletters", "recipients", id, query] as const,
  unsubscribed: (query: Record<string, string | undefined>) =>
    ["school", "newsletters", "unsubscribed", query] as const,
};

export interface PreviewBody {
  subject: string;
  preheader: string;
  blocks: unknown[];
}

export function useNewsletters(query: { status?: string; q?: string; page?: string }) {
  return useQuery({
    queryKey: newsletterKeys.list(query),
    queryFn: ({ signal }) => api.get(`${BASE}/`, { query, schema: paginated(rowSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useNewsletter(id: string) {
  return useQuery({
    queryKey: newsletterKeys.one(id),
    queryFn: ({ signal }) => api.get(`${BASE}/${id}/`, { schema: detailSchema, signal }),
    enabled: id !== "",
    retry: false,
    // While it's going out, the figures fill in.
    refetchInterval: (query) => (query.state.data?.status === "sending" ? 3000 : false),
  });
}

export function useNewsletterOptions() {
  return useQuery({
    queryKey: newsletterKeys.options,
    queryFn: ({ signal }) => api.get(`${BASE}/options/`, { schema: optionsSchema, signal }),
    staleTime: 60_000,
  });
}

export function useEstimate(audience: Audience, enabled: boolean) {
  return useQuery({
    queryKey: newsletterKeys.estimate(audience),
    queryFn: ({ signal }) =>
      api.post(`${BASE}/estimate/`, { audience }, { schema: estimateSchema, signal }),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePreview(body: PreviewBody) {
  return useQuery({
    queryKey: newsletterKeys.preview(body),
    queryFn: ({ signal }) => api.post(`${BASE}/preview/`, body, { schema: previewSchema, signal }),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useRecipients(id: string, query: { status?: string; q?: string; page?: string }) {
  return useQuery({
    queryKey: newsletterKeys.recipients(id, query),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/${id}/recipients/`, { query, schema: paginated(recipientSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useUnsubscribed(query: { q?: string; page?: string }, enabled = true) {
  return useQuery({
    queryKey: newsletterKeys.unsubscribed(query),
    queryFn: ({ signal }) =>
      api.get(`${BASE}/unsubscribed/`, { query, schema: paginated(unsubscribedSchema), signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

function useAfter() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: newsletterKeys.all });
}

export function useSaveNewsletter() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.put(`${BASE}/${id}/`, body, { schema: detailSchema })
        : api.post(`${BASE}/`, body, { schema: detailSchema }),
    onSuccess: after,
  });
}

export type NewsletterAction = "send" | "schedule" | "unschedule" | "duplicate";

export function useNewsletterAction() {
  const after = useAfter();
  return useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: NewsletterAction;
      body?: Record<string, unknown>;
    }) => api.post(`${BASE}/${id}/${action}/`, body ?? {}, { schema: detailSchema }),
    onSuccess: after,
  });
}

export function useSendTest() {
  return useMutation({
    mutationFn: ({ id, to }: { id: string; to: string[] }) =>
      api.post(
        `${BASE}/${id}/test/`,
        { to },
        { schema: z.object({ sent_to: z.array(z.string()) }) },
      ),
  });
}

export function useDeleteNewsletter() {
  const after = useAfter();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${BASE}/${id}/`),
    onSuccess: after,
  });
}

export function useResubscribe() {
  const after = useAfter();
  return useMutation({
    mutationFn: (email: string) =>
      apiRequest(`${BASE}/unsubscribed/`, { method: "DELETE", body: { email } }),
    onSuccess: after,
  });
}

export function useUploadImage() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("file", file);
      return postForm(`${BASE}/images/`, form, uploadedSchema);
    },
  });
}
