"use client";

import { paginated } from "@repo/api";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** Announcements (07/01, 07/02): backend apps/communication/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const ref = z.object({ id: z.string(), name: z.string() });

export const attachmentSchema = z.object({
  id: z.string(),
  filename: z.string(),
  content_type: text,
  size: z.number(),
});

export type Attachment = z.infer<typeof attachmentSchema>;

const announcementSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  author: z.object({ full_name: text, initials: text, label: text }),
  audience: z.string(),
  audience_tags: z.array(z.string()),
  classes: z.array(ref),
  students: z.array(ref).optional(),
  include_parents: z.boolean(),
  include_class_teachers: z.boolean(),
  campus: ref.nullish(),
  channels: z.array(z.string()),
  pinned: z.boolean(),
  status: z.string(),
  scheduled_for: text,
  sent_at: text,
  attachment: attachmentSchema.nullable(),
  read: z.boolean(),
  reach: z
    .object({ read: z.number().nullable(), of: z.number().nullable() })
    .passthrough()
    .optional(),
});

export type Announcement = z.infer<typeof announcementSchema>;

const sideSchema = z.object({
  pending: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      scheduled_for: text,
      updated_at: text,
    }),
  ),
  reach: z
    .object({
      sent_this_month: z.number(),
      average_read_rate: z.number().nullable(),
      sms_credits: z.number().nullable(),
    })
    .nullable(),
});

export type Side = z.infer<typeof sideSchema>;

const optionsSchema = z.object({
  audiences: z.array(z.object({ key: z.string(), label: z.string() })),
  channels: z.array(z.object({ key: z.string(), label: z.string() })),
  classes: z.array(ref),
  can_pin: z.boolean(),
  // Multi-Campus: post to one campus; limited staff must.
  campuses: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  campus_required: z.boolean().default(false),
});

export type ComposeOptions = z.infer<typeof optionsSchema>;

const smsInfoSchema = z.object({
  characters: z.number(),
  limit: z.number(),
  parts: z.number(),
  encoding: text,
});

export type SmsInfo = z.infer<typeof smsInfoSchema>;

const estimateSchema = z.object({
  people: z.number(),
  app: z.number(),
  sms: z.number(),
  sms_parts: z.number(),
  credits: z.number(),
  email: z.number(),
  sms_info: smsInfoSchema,
});

export type Estimate = z.infer<typeof estimateSchema>;

export interface EstimateBody {
  title: string;
  body: string;
  audience: string;
  classes: string[];
  students?: string[];
  include_parents: boolean;
  include_class_teachers: boolean;
  campus?: string | null;
}

export const announcementKeys = {
  all: ["school", "announcements"] as const,
  feed: (query: Record<string, string | undefined>) =>
    ["school", "announcements", "feed", query] as const,
  side: ["school", "announcements", "side"] as const,
  options: ["school", "announcements", "options"] as const,
  one: (id: string) => ["school", "announcements", "one", id] as const,
  estimate: (body: EstimateBody) => ["school", "announcements", "estimate", body] as const,
};

export function useAnnouncements(query: { audience?: string; q?: string; page?: string }) {
  return useQuery({
    queryKey: announcementKeys.feed(query),
    queryFn: ({ signal }) =>
      api.get("v1/announcements/", { query, schema: paginated(announcementSchema), signal }),
    placeholderData: keepPreviousData,
  });
}

export function useAnnouncementSide() {
  return useQuery({
    queryKey: announcementKeys.side,
    queryFn: ({ signal }) => api.get("v1/announcements/side/", { schema: sideSchema, signal }),
  });
}

export function useComposeOptions(enabled = true) {
  return useQuery({
    queryKey: announcementKeys.options,
    queryFn: ({ signal }) =>
      api.get("v1/announcements/options/", { schema: optionsSchema, signal }),
    enabled,
    staleTime: 60_000,
  });
}

export function useAnnouncement(id: string) {
  return useQuery({
    queryKey: announcementKeys.one(id),
    queryFn: ({ signal }) =>
      api.get(`v1/announcements/${id}/`, { schema: announcementSchema, signal }),
    enabled: id !== "",
    retry: false,
  });
}

/** Who it reaches and what SMS costs, for the numbers under each channel. */
export function useEstimate(body: EstimateBody, enabled: boolean) {
  return useQuery({
    queryKey: announcementKeys.estimate(body),
    queryFn: ({ signal }) =>
      api.post("v1/announcements/estimate/", body, { schema: estimateSchema, signal }),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

function useAfterAnnouncement() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: announcementKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "dashboard"] });
    void client.invalidateQueries({ queryKey: ["school", "notifications"] });
  };
}

export function useSaveAnnouncement() {
  const after = useAfterAnnouncement();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id
        ? api.patch(`v1/announcements/${id}/`, body, { schema: announcementSchema })
        : api.post("v1/announcements/", body, { schema: announcementSchema }),
    onSuccess: after,
  });
}

export function useDeleteAnnouncement() {
  const after = useAfterAnnouncement();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/announcements/${id}/`),
    onSuccess: after,
  });
}

export function useMarkAnnouncementRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`v1/announcements/${id}/read/`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["school", "notifications"] }),
  });
}

export function useUploadAttachment() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("file", file);
      return postForm("v1/attachments/", form, attachmentSchema);
    },
  });
}
