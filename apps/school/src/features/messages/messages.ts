import type { Message, Presence, Receipt } from "./api";

/** Messages & chat (07/04, 07/05, C1). Tested in messages.test.ts. */

export const MESSAGE_TABS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "parents", label: "Parents" },
  { value: "staff", label: "Staff" },
  { value: "groups", label: "Groups" },
] as const;

/** Not chips: reached from links above the list. */
export const OTHER_TABS = ["archived", "requests"] as const;

export type MessageTab = (typeof MESSAGE_TABS)[number]["value"] | (typeof OTHER_TABS)[number];

export const isTab = (value: string | null): value is MessageTab =>
  MESSAGE_TABS.some((tab) => tab.value === value) ||
  (OTHER_TABS as readonly string[]).includes(value ?? "");

/** The API sends 50 at a time; a full page means there may be older ones. */
export const PAGE = 50;
export const MESSAGE_LIMIT = 4000;

/** Older pages loaded by hand, then the latest page (polled), without repeats, oldest first.
 * Messages still being sent (pending) go last, unless the API already has them (same
 * client_id). */
export function mergeMessages(
  older: Message[],
  latest: Message[],
  pending: Message[] = [],
): Message[] {
  const seen = new Set<string>();
  const sent = new Set<string>();
  const merged: Message[] = [];
  for (const message of [...older, ...latest]) {
    if (seen.has(message.id)) continue;
    seen.add(message.id);
    if (message.client_id) sent.add(message.client_id);
    merged.push(message);
  }
  for (const message of pending) {
    if (message.client_id && sent.has(message.client_id)) continue;
    if (seen.has(message.id)) continue;
    seen.add(message.id);
    merged.push(message);
  }
  return merged;
}

// --- C1: the chat ------------------------------------------------------------------------------

export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "👏", "✅"] as const;
export const EDIT_MINUTES = 15;
export const VOICE_SECONDS = 120;
export const TYPING_EVERY_MS = 3_000;
export const TYPING_SHOWN_MS = 6_000;

export const MUTE_CHOICES = [
  { value: "8h", label: "For 8 hours" },
  { value: "week", label: "For a week" },
  { value: "always", label: "Always" },
] as const;

/** Edits are allowed for 15 minutes after sending (the API checks too). */
export function canEdit(message: Message, now: Date = new Date()): boolean {
  if (!message.mine || message.system || message.deleted || message.id.startsWith("pending:"))
    return false;
  return now.getTime() - new Date(message.created_at).getTime() <= EDIT_MINUTES * 60_000;
}

/** Where the "New messages" line goes: before the first message from someone else after
 * the time you last read the conversation. -1: nothing new. */
export function firstUnread(messages: Message[], lastReadAt: string | null | undefined): number {
  const since = lastReadAt ? new Date(lastReadAt).getTime() : null;
  return messages.findIndex(
    (message) =>
      !message.mine &&
      !message.system &&
      (since === null || new Date(message.created_at).getTime() > since),
  );
}

/** The ticks' words, for screen readers and the tooltip. */
export function receiptLabel(receipt: Receipt | null | undefined, group: boolean): string {
  if (!receipt) return "";
  if (group && receipt.of > 1) {
    if (receipt.state === "read") return "Read by everyone";
    if (receipt.read > 0) return `Read by ${receipt.read} of ${receipt.of}`;
    return receipt.state === "delivered" ? "Delivered to everyone" : "Sent";
  }
  return { sent: "Sent", delivered: "Delivered", read: "Read" }[receipt.state];
}

/** "Online", "Last seen today at 14:05", "Last seen yesterday at 09:12", "Last seen 3 Dec". */
export function presenceText(
  presence: Presence | null | undefined,
  clock: (value: string) => string,
  now: Date = new Date(),
): string {
  if (!presence) return "";
  if (presence.online) return "Online";
  if (!presence.last_seen) return "";
  const seen = new Date(presence.last_seen);
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((day(now).getTime() - day(seen).getTime()) / 86_400_000);
  if (days <= 0) return `Last seen today at ${clock(presence.last_seen)}`;
  if (days === 1) return `Last seen yesterday at ${clock(presence.last_seen)}`;
  const month = seen.toLocaleDateString("en-GH", { month: "short" });
  return `Last seen ${seen.getDate()} ${month}`;
}

/** "Kojo is typing…", "Kojo and Ama are typing…", "3 people are typing…". */
export function typingText(names: string[]): string {
  const first = names.map((name) => name.split(" ")[0] ?? name);
  if (first.length === 0) return "";
  if (first.length === 1) return `${first[0]} is typing…`;
  if (first.length === 2) return `${first[0]} and ${first[1]} are typing…`;
  return `${first.length} people are typing…`;
}

/** "0:07", "1:45". */
export function duration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** The "@ka" being typed just before the caret, if any: what to look up for a mention. */
export function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const found = /(^|\s)@([^\s@]{0,30})$/.exec(before);
  if (!found) return null;
  const query = found[2] ?? "";
  return { start: caret - query.length - 1, query };
}

/** Put "@Full Name " in place of the "@ka" being typed. */
export function insertMention(
  text: string,
  start: number,
  caret: number,
  name: string,
): { text: string; caret: number } {
  const inserted = `@${name} `;
  return {
    text: text.slice(0, start) + inserted + text.slice(caret),
    caret: start + inserted.length,
  };
}

/** Only the people still named in the text (a mention deleted while writing goes). */
export function keptMentions(text: string, chosen: Record<string, string>): string[] {
  return Object.entries(chosen)
    .filter(([, name]) => text.includes(`@${name}`))
    .map(([id]) => id);
}

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string; href: string }
  | { kind: "mention"; text: string };

const LINK = /https?:\/\/[^\s<>"']+/gi;

/** A message's text as plain text, links (http and https only) and @mentions. */
export function segments(body: string, mentions: string[] = []): Segment[] {
  const parts: Segment[] = [];
  const names = mentions.filter(Boolean).map((name) => `@${name}`);
  const pushText = (text: string) => {
    if (!text) return;
    if (names.length === 0) {
      parts.push({ kind: "text", text });
      return;
    }
    let rest = text;
    while (rest) {
      let at = -1;
      let name = "";
      for (const candidate of names) {
        const index = rest.indexOf(candidate);
        if (index !== -1 && (at === -1 || index < at)) {
          at = index;
          name = candidate;
        }
      }
      if (at === -1) {
        parts.push({ kind: "text", text: rest });
        return;
      }
      if (at > 0) parts.push({ kind: "text", text: rest.slice(0, at) });
      parts.push({ kind: "mention", text: name });
      rest = rest.slice(at + name.length);
    }
  };
  let last = 0;
  for (const match of body.matchAll(LINK)) {
    const raw = match[0];
    const href = raw.replace(/[.,;:!?)\]}]+$/, "");
    const index = match.index ?? 0;
    pushText(body.slice(last, index));
    parts.push({ kind: "link", text: href, href });
    last = index + href.length;
  }
  pushText(body.slice(last));
  return parts;
}

/** A short line for a reply quote or the pinned bar. */
export function quoteText(body: string, contentType: string, deleted: boolean): string {
  if (deleted) return "This message was deleted";
  if (contentType.startsWith("audio/")) return "🎤 Voice note";
  if (contentType.startsWith("image/")) return body ? `📷 ${body}` : "📷 Photo";
  if (contentType && !body) return "📎 File";
  return body;
}

export function groupByDay<T extends { created_at: string }>(
  items: T[],
  heading: (value: string) => string,
) {
  const groups: { heading: string; items: T[] }[] = [];
  for (const item of items) {
    const label = heading(item.created_at);
    const last = groups[groups.length - 1];
    if (last && last.heading === label) last.items.push(item);
    else groups.push({ heading: label, items: [item] });
  }
  return groups;
}

export interface NewValues {
  kind: "direct" | "group";
  name: string;
  people: Record<string, string>;
  groups: string[];
  text: string;
  admins_only: boolean;
}

export type NewErrors = Partial<Record<"name" | "people" | "text", string>>;

/** Everyone chosen, one by one and through the quick-add groups, without repeats. */
export function memberIds(
  values: Pick<NewValues, "people" | "groups">,
  quick: { key: string; people: string[] }[],
) {
  const ids = new Set(Object.keys(values.people));
  for (const group of quick)
    if (values.groups.includes(group.key)) for (const id of group.people) ids.add(id);
  return [...ids];
}

export function validateNew(values: NewValues, members: string[]): NewErrors {
  const errors: NewErrors = {};
  if (values.kind === "direct") {
    if (members.length !== 1) errors.people = "Choose who to message.";
    if (!values.text.trim()) errors.text = "Write a message.";
    return errors;
  }
  if (!values.name.trim()) errors.name = "Give the group a name.";
  if (members.length === 0) errors.people = "Add at least one person.";
  else if (members.length > 500) errors.people = "Groups can have up to 500 people.";
  return errors;
}

export function newBody(values: NewValues, members: string[]) {
  if (values.kind === "direct")
    return {
      kind: "direct" as const,
      to: members[0],
      text: values.text.trim(),
      admins_only: false,
    };
  return {
    kind: "group" as const,
    name: values.name.trim(),
    members,
    text: values.text.trim(),
    admins_only: values.admins_only,
  };
}

export const canSend = (text: string, attachment: string | null) =>
  text.trim() !== "" || attachment !== null;
