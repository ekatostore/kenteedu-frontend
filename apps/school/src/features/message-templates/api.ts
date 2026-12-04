"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api";

/** Message templates (07/06): backend apps/communication/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

const smsInfoSchema = z.object({
  characters: z.number(),
  limit: z.number(),
  parts: z.number(),
  encoding: text,
});

const templateSchema = z.object({
  id: z.string(),
  key: text,
  name: z.string(),
  channels: z.array(z.string()),
  auto: z.boolean(),
  system: z.boolean(),
  sent_when: text,
  sms_text: text,
  email_subject: text,
  email_text: text,
  app_text: text,
  placeholders: z.array(z.string()),
  sms_info: smsInfoSchema,
});

export type Template = z.infer<typeof templateSchema>;

const listSchema = z.object({
  results: z.array(templateSchema),
  placeholders: z.record(z.string(), z.string()),
});

const previewSchema = z.object({ preview: z.string(), sms_info: smsInfoSchema });

export const templateKeys = {
  all: ["school", "templates"] as const,
  list: ["school", "templates", "list"] as const,
  preview: (value: string) => ["school", "templates", "preview", value] as const,
};

export function useTemplates() {
  return useQuery({
    queryKey: templateKeys.list,
    queryFn: ({ signal }) => api.get("v1/message-templates/", { schema: listSchema, signal }),
  });
}

/** The text with the sample values filled in, and what it costs as an SMS. */
export function usePreview(value: string) {
  return useQuery({
    queryKey: templateKeys.preview(value),
    queryFn: ({ signal }) =>
      api.post("v1/message-templates/preview/", { text: value }, { schema: previewSchema, signal }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
  });
}

export type TemplateChanges = Partial<
  Pick<
    Template,
    "name" | "sms_text" | "email_subject" | "email_text" | "app_text" | "channels" | "auto"
  >
>;

function useAfterTemplate() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: templateKeys.list });
}

export function useSaveTemplate() {
  const after = useAfterTemplate();
  return useMutation({
    mutationFn: ({ id, changes }: { id?: string; changes: TemplateChanges }) =>
      id
        ? api.patch(`v1/message-templates/${id}/`, changes, { schema: templateSchema })
        : api.post("v1/message-templates/", changes, { schema: templateSchema }),
    onSuccess: after,
  });
}

export function useDeleteTemplate() {
  const after = useAfterTemplate();
  return useMutation({
    mutationFn: (id: string) => api.delete(`v1/message-templates/${id}/`),
    onSuccess: after,
  });
}

export function useSendTest() {
  return useMutation({
    mutationFn: ({ id, channel }: { id: string; channel: "sms" | "email" }) =>
      api.post(
        `v1/message-templates/${id}/test/`,
        { channel },
        { schema: z.object({ sent_to: text }) },
      ),
  });
}
