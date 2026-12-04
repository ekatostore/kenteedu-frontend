"use client";

import { paginated } from "@repo/api";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { useLiveConnected } from "@/features/live/live-provider";
import { api } from "@/lib/api";
import { postForm } from "@/lib/upload";

/** Messages & chat (07/04, 07/05, C1): backend apps/communication/views.py. */

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const chatFileSchema = z.object({
  id: z.string(),
  filename: z.string(),
  content_type: text,
  size: z.number(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  duration: z.number().nullish(),
});

export type ChatFile = z.infer<typeof chatFileSchema>;

export const personSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  initials: text,
  kind: text,
  description: text,
});

export type Person = z.infer<typeof personSchema>;

const conversationSchema = z.object({
  id: z.string(),
  kind: z.string(),
  title: z.string(),
  subtitle: text,
  initials: text,
  admins_only: z.boolean(),
  last_message: text,
  last_message_at: text,
  unread: z.number(),
  status: z.enum(["accepted", "request", "declined"]).catch("accepted"),
  requested_by_me: z.boolean().catch(false),
  muted: z.boolean().catch(false),
  muted_until: text,
  archived: z.boolean().catch(false),
});

export type Conversation = z.infer<typeof conversationSchema>;

const receiptSchema = z.object({
  state: z.enum(["sent", "delivered", "read"]),
  read: z.number(),
  of: z.number(),
});

export type Receipt = z.infer<typeof receiptSchema>;

const reactionSchema = z.object({
  emoji: z.string(),
  count: z.number(),
  mine: z.boolean(),
  people: z.array(z.string()),
});

export type Reaction = z.infer<typeof reactionSchema>;

export const messageSchema = z.object({
  id: z.string(),
  body: text,
  sender: personSchema.omit({ description: true }).nullable(),
  mine: z.boolean(),
  system: z.boolean(),
  attachment: chatFileSchema.nullable(),
  created_at: z.string(),
  client_id: z.string().nullish(),
  reply_to: z
    .object({
      id: z.string(),
      sender: text,
      body: text,
      content_type: text,
      deleted: z.boolean(),
    })
    .nullish(),
  forwarded: z.boolean().catch(false),
  mentions: z.array(z.object({ id: z.string(), full_name: z.string() })).catch([]),
  edited: z.boolean().catch(false),
  deleted: z.boolean().catch(false),
  reactions: z.array(reactionSchema).catch([]),
  link_preview: z
    .object({ url: z.string(), title: z.string(), description: text, site: text })
    .nullish(),
  receipt: receiptSchema.nullish(),
  can_delete: z.boolean().catch(false),
});

export type Message = z.infer<typeof messageSchema>;

const presenceSchema = z.object({ online: z.boolean(), last_seen: z.string().nullable() });

export type Presence = z.infer<typeof presenceSchema>;

const threadSchema = z.object({
  conversation: conversationSchema,
  people: z.array(personSchema.extend({ is_admin: z.boolean() })),
  can_post: z.boolean(),
  is_admin: z.boolean().catch(false),
  can_pin: z.boolean().catch(false),
  messages: z.array(messageSchema),
  last_read_at: z.string().nullish(),
  pinned: z.object({ id: z.string(), sender: text, body: text }).nullish(),
  presence: presenceSchema.nullish(),
  office_hours: text,
});

export type Thread = z.infer<typeof threadSchema>;

const hitSchema = z.object({
  id: z.string(),
  body: text,
  sender: text,
  created_at: z.string(),
  conversation: z.object({ id: z.string(), title: z.string() }).optional(),
});

export type Hit = z.infer<typeof hitSchema>;

export const messageKeys = {
  all: ["school", "messages"] as const,
  list: (query: Record<string, string | undefined>) =>
    ["school", "messages", "list", query] as const,
  thread: (id: string) => ["school", "messages", "thread", id] as const,
  around: (id: string, message: string) => ["school", "messages", "around", id, message] as const,
  presence: (id: string) => ["school", "messages", "presence", id] as const,
  search: (id: string, q: string) => ["school", "messages", "search", id, q] as const,
  contacts: (q: string, kind: string) => ["school", "messages", "contacts", q, kind] as const,
  groups: ["school", "messages", "quick-groups"] as const,
  preferences: ["school", "messages", "preferences"] as const,
  settings: ["school", "messages", "settings"] as const,
  reports: (status: string, page: string) =>
    ["school", "messages", "reports", status, page] as const,
  report: (id: string) => ["school", "messages", "report", id] as const,
};

/** The conversation list, checked every 30 seconds for new messages (every 2 minutes while
 * the live connection pushes them). */
export function useConversations(query: { tab?: string; q?: string; page?: string }) {
  const live = useLiveConnected();
  return useQuery({
    queryKey: messageKeys.list(query),
    queryFn: ({ signal }) =>
      api.get("v1/messages/", { query, schema: paginated(conversationSchema), signal }),
    placeholderData: keepPreviousData,
    refetchInterval: live ? 120_000 : 30_000,
  });
}

/** The latest page of a conversation (opening it marks it read), checked every 10 seconds. */
export function useThread(id: string) {
  const client = useQueryClient();
  const live = useLiveConnected();
  return useQuery({
    queryKey: messageKeys.thread(id),
    queryFn: async ({ signal }) => {
      const before = client.getQueryData<Thread>(messageKeys.thread(id));
      const thread = await api.get(`v1/messages/${id}/`, { schema: threadSchema, signal });
      // Opening it marked it read: the Messages badge and the list catch up when there's news.
      if (before?.messages.at(-1)?.id !== thread.messages.at(-1)?.id) {
        void client.invalidateQueries({ queryKey: ["school", "notifications", "counts"] });
        void client.invalidateQueries({ queryKey: ["school", "messages", "list"] });
      }
      return thread;
    },
    enabled: id !== "",
    refetchInterval: live ? 120_000 : 10_000,
    retry: false,
  });
}

/** Older messages, before the first one on screen. */
export function fetchOlder(id: string, before: string) {
  return api.get(`v1/messages/${id}/`, { query: { before }, schema: threadSchema });
}

/** A search result with the messages either side of it. */
export function fetchAround(id: string, around: string) {
  return api.get(`v1/messages/${id}/`, { query: { around }, schema: threadSchema });
}

/** Online or last seen (direct conversations), checked every 30 seconds while open. */
export function usePresence(id: string, enabled: boolean) {
  return useQuery({
    queryKey: messageKeys.presence(id),
    queryFn: ({ signal }) =>
      api.get(`v1/messages/${id}/presence/`, {
        schema: z.object({ presence: presenceSchema.nullable() }),
        signal,
      }),
    enabled,
    refetchInterval: 30_000,
  });
}

export function useConversationSearch(id: string, q: string) {
  return useQuery({
    queryKey: messageKeys.search(id, q),
    queryFn: ({ signal }) =>
      api.get(`v1/messages/${id}/search/`, {
        query: { q },
        schema: z.object({ results: z.array(hitSchema) }),
        signal,
      }),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

/** Messages in every conversation (the list's search box). */
export function useMessageSearch(q: string) {
  return useQuery({
    queryKey: messageKeys.search("", q),
    queryFn: ({ signal }) =>
      api.get("v1/messages/search/", {
        query: { q },
        schema: z.object({ results: z.array(hitSchema) }),
        signal,
      }),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function useContacts(q: string, kind: string, enabled: boolean) {
  return useQuery({
    queryKey: messageKeys.contacts(q, kind),
    queryFn: ({ signal }) =>
      api.get("v1/messages/contacts/", {
        query: { q: q || undefined, kind: kind || undefined },
        schema: z.object({ results: z.array(personSchema) }),
        signal,
      }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useQuickGroups(enabled: boolean) {
  return useQuery({
    queryKey: messageKeys.groups,
    queryFn: ({ signal }) =>
      api.get("v1/messages/quick-groups/", {
        schema: z.object({
          results: z.array(
            z.object({ key: z.string(), label: z.string(), people: z.array(z.string()) }),
          ),
        }),
        signal,
      }),
    enabled,
    staleTime: 60_000,
  });
}

function useAfterMessages() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: messageKeys.all });
    void client.invalidateQueries({ queryKey: ["school", "notifications", "counts"] });
  };
}

export function useStartConversation() {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (body: {
      kind: "direct" | "group";
      to?: string;
      name?: string;
      members?: string[];
      text: string;
      admins_only: boolean;
    }) => api.post("v1/messages/", body, { schema: conversationSchema }),
    onSuccess: after,
  });
}

export interface SendBody {
  text: string;
  attachment: string | null;
  reply_to?: string | null;
  mentions?: string[];
  client_id: string;
}

export function sendMessage(id: string, body: SendBody) {
  return api.post(`v1/messages/${id}/`, body, { schema: messageSchema });
}

/** A message the API has: into the conversation on screen, without waiting for a refetch. */
export function addToThread(client: QueryClient, id: string, message: Message) {
  client.setQueryData<Thread>(messageKeys.thread(id), (thread) => {
    if (!thread || thread.messages.some((item) => item.id === message.id)) return thread;
    return { ...thread, messages: [...thread.messages, message] };
  });
}

/** One message changed (edited, reacted to): put the API's copy in place. */
function replaceInThread(client: QueryClient, id: string, message: Message) {
  client.setQueryData<Thread>(messageKeys.thread(id), (thread) =>
    thread
      ? {
          ...thread,
          messages: thread.messages.map((item) => (item.id === message.id ? message : item)),
        }
      : thread,
  );
}

function useAfterChange(id: string) {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: messageKeys.thread(id) });
    void client.invalidateQueries({ queryKey: ["school", "messages", "list"] });
  };
}

export function useEditMessage(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ message, text }: { message: string; text: string }) =>
      api.patch(`v1/messages/${id}/messages/${message}/`, { text }, { schema: messageSchema }),
    onSuccess: (message) => {
      replaceInThread(client, id, message);
      void client.invalidateQueries({ queryKey: ["school", "messages", "list"] });
    },
  });
}

export function useDeleteMessage(id: string) {
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: (message: string) => api.delete(`v1/messages/${id}/messages/${message}/`),
    onSuccess: after,
  });
}

/** Your reaction: shown at once, then the API's count. */
export function useReact(id: string) {
  const client = useQueryClient();
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: ({ message, emoji }: { message: string; emoji: string }) =>
      api.post(
        `v1/messages/${id}/messages/${message}/reactions/`,
        { emoji },
        { schema: z.object({ emoji: z.string().nullable() }) },
      ),
    onMutate: async ({ message, emoji }) => {
      await client.cancelQueries({ queryKey: messageKeys.thread(id) });
      client.setQueryData<Thread>(messageKeys.thread(id), (thread) =>
        thread
          ? {
              ...thread,
              messages: thread.messages.map((item) =>
                item.id === message
                  ? { ...item, reactions: toggleReaction(item.reactions, emoji) }
                  : item,
              ),
            }
          : thread,
      );
    },
    onSettled: after,
  });
}

/** Your reaction as the API will have it: the same emoji takes it off, another changes it. */
export function toggleReaction(reactions: Message["reactions"], emoji: string) {
  const mine = reactions.find((reaction) => reaction.mine);
  const next = reactions
    .map((reaction) =>
      reaction.mine
        ? {
            ...reaction,
            count: reaction.count - 1,
            mine: false,
            people: reaction.people.slice(0, -1),
          }
        : reaction,
    )
    .filter((reaction) => reaction.count > 0);
  if (mine?.emoji === emoji) return next;
  const found = next.find((reaction) => reaction.emoji === emoji);
  if (found) return next.map((r) => (r === found ? { ...r, count: r.count + 1, mine: true } : r));
  return [...next, { emoji, count: 1, mine: true, people: ["You"] }];
}

export function usePin(id: string) {
  const after = useAfterChange(id);
  return useMutation({
    mutationFn: (message: string | null) =>
      api.put(
        `v1/messages/${id}/pin/`,
        { message },
        { schema: z.object({ pinned: z.string().nullable() }) },
      ),
    onSuccess: after,
  });
}

export function useForward(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: ({ message, to }: { message: string; to: string[] }) =>
      api.post(
        `v1/messages/${id}/messages/${message}/forward/`,
        { to },
        { schema: z.object({ sent: z.number() }) },
      ),
    onSuccess: after,
  });
}

export const REPORT_REASONS = [
  { value: "bullying", label: "Bullying or harassment" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "safety", label: "A child’s safety" },
  { value: "spam", label: "Spam or scam" },
  { value: "other", label: "Something else" },
] as const;

export function useReportMessage(id: string) {
  return useMutation({
    mutationFn: ({ message, reason, note }: { message: string; reason: string; note: string }) =>
      api.post(`v1/messages/${id}/messages/${message}/report/`, { reason, note }),
  });
}

/** Mute (8h, week, always, off) or archive, for me only. */
export function useConversationSettings(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (body: { mute?: string; archived?: boolean }) =>
      api.patch(`v1/messages/${id}/settings/`, body, { schema: conversationSchema }),
    onSuccess: after,
  });
}

export function useAnswerRequest(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (accept: boolean) =>
      api.post(`v1/messages/${id}/request/`, { accept }, { schema: conversationSchema }),
    onSuccess: after,
  });
}

/** A voice note: the recording, and how long it is in seconds. */
export function uploadVoice(blob: Blob, seconds: number) {
  const form = new FormData();
  const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
  form.set("file", blob, `voice.${extension}`);
  form.set("kind", "voice");
  form.set("duration", String(Math.max(1, Math.round(seconds))));
  return postForm("v1/attachments/", form, chatFileSchema);
}

export function useUploadChatFile() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("file", file);
      return postForm("v1/attachments/", form, chatFileSchema);
    },
  });
}

export function useAddPeople(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (people: string[]) =>
      api.post(
        `v1/messages/${id}/people/`,
        { people },
        { schema: z.object({ added: z.number() }) },
      ),
    onSuccess: after,
  });
}

export function useRemovePerson(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (person: string) => api.delete(`v1/messages/${id}/people/${person}/`),
    onSuccess: after,
  });
}

/** A group admin renames the group or changes who may post. */
export function useUpdateGroup(id: string) {
  const after = useAfterMessages();
  return useMutation({
    mutationFn: (body: { name?: string; admins_only?: boolean }) =>
      api.patch(`v1/messages/${id}/`, body),
    onSuccess: after,
  });
}

// --- my chat privacy and quiet hours (My profile) ----------------------------------------------

const preferenceSchema = z.object({
  read_receipts: z.boolean(),
  last_seen: z.boolean(),
  quiet_hours: z.boolean(),
  quiet_start: z.string(),
  quiet_end: z.string(),
});

export type ChatPreference = z.infer<typeof preferenceSchema>;

export function useChatPreferences(enabled = true) {
  return useQuery({
    queryKey: messageKeys.preferences,
    queryFn: ({ signal }) =>
      api.get("v1/messages/preferences/", { schema: preferenceSchema, signal }),
    enabled,
  });
}

export function useSaveChatPreferences() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<ChatPreference>) =>
      api.put("v1/messages/preferences/", body, { schema: preferenceSchema }),
    onSuccess: (saved) => {
      client.setQueryData(messageKeys.preferences, saved);
      void client.invalidateQueries({ queryKey: ["school", "messages", "thread"] });
    },
  });
}

// --- the school's chat settings (Settings → Chat) ----------------------------------------------

const settingsSchema = z.object({
  retention_days: z.number(),
  retention_choices: z.array(z.number()),
  office_hours: text,
  link_previews: z.boolean(),
});

export type ChatSettings = z.infer<typeof settingsSchema>;

export function useChatSettings(enabled = true) {
  return useQuery({
    queryKey: messageKeys.settings,
    queryFn: ({ signal }) => api.get("v1/messages/settings/", { schema: settingsSchema, signal }),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useSaveChatSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Omit<ChatSettings, "retention_choices">>) =>
      api.put("v1/messages/settings/", body, { schema: settingsSchema }),
    onSuccess: (saved) => client.setQueryData(messageKeys.settings, saved),
  });
}

// --- reported messages (Messages → Reports) ----------------------------------------------------

const reportSchema = z.object({
  id: z.string(),
  reason: z.string(),
  reason_label: z.string(),
  note: text,
  body: text,
  sender_name: text,
  reported_by: text,
  status: z.string(),
  status_label: z.string(),
  created_at: z.string(),
  reviewed_by: text,
  reviewed_at: text,
  review_note: text,
  message_deleted: z.boolean(),
});

export type Report = z.infer<typeof reportSchema>;

const reportDetailSchema = reportSchema.extend({
  conversation: text,
  context: z.array(
    z.object({
      id: z.string(),
      sender: text,
      body: text,
      system: z.boolean(),
      reported: z.boolean(),
      created_at: z.string(),
      has_file: z.boolean(),
    }),
  ),
});

export type ReportDetail = z.infer<typeof reportDetailSchema>;

export function useReports(status: "open" | "closed", page: string) {
  return useQuery({
    queryKey: messageKeys.reports(status, page),
    queryFn: ({ signal }) =>
      api.get("v1/messages/reports/", {
        query: { status, page: page || undefined },
        schema: paginated(reportSchema),
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: messageKeys.report(id),
    queryFn: ({ signal }) =>
      api.get(`v1/messages/reports/${id}/`, { schema: reportDetailSchema, signal }),
  });
}

export function useReviewReport(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { action: "dismiss" | "remove"; note: string }) =>
      api.patch(`v1/messages/reports/${id}/`, body, { schema: reportSchema }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["school", "messages", "reports"] });
      void client.invalidateQueries({ queryKey: messageKeys.report(id) });
      void client.invalidateQueries({ queryKey: ["school", "notifications"] });
    },
  });
}
