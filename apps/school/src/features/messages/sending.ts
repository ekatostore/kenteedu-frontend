"use client";

import { ApiError } from "@repo/api";
import { useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { useSession } from "@/features/auth/session";
import { isOfflineError } from "@/features/offline/network";
import { messageKey, queueMessage, type MessageItem } from "@/features/offline/outbox";
import { drop, itemFor, put } from "@/features/offline/store";
import { flush } from "@/features/offline/sync";
import { useOutbox } from "@/features/offline/use-outbox";
import { FALLBACK_ERROR } from "@/lib/api";

import { addToThread, sendMessage, type ChatFile, type Message, type SendBody } from "./api";

/**
 * Sending feels instant (C1): the message shows at once with a clock, then the ticks once
 * the API has it. With no connection it waits on this phone (the offline outbox) and goes
 * when the connection comes back; a refused one can be tried again or deleted. The message's
 * client_id means a retry never posts it twice.
 */

export interface Pending {
  conversation: string;
  body: SendBody;
  /** What to show while it's on its way. */
  message: Message;
  status: "sending" | "failed";
  problem?: string;
  /** The photo as it is on this device, shown until the API's copy is there. */
  preview?: string | null;
}

let pending: Pending[] = [];
const listeners = new Set<() => void>();

function set(next: Pending[]) {
  pending = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(clientId: string, change: Partial<Pending> | null) {
  if (change === null) {
    const gone = pending.find((item) => item.body.client_id === clientId);
    // Let the API's picture load before the local copy goes.
    if (gone?.preview) window.setTimeout(() => URL.revokeObjectURL(gone.preview!), 10_000);
  }
  set(
    change === null
      ? pending.filter((item) => item.body.client_id !== clientId)
      : pending.map((item) => (item.body.client_id === clientId ? { ...item, ...change } : item)),
  );
}

export function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Older browsers: still a version 4 UUID.
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (
      Number(c) ^
      (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))
    ).toString(16),
  );
}

/** A message on its way, shaped like the API's so it sits in the conversation. */
export function draftMessage(
  body: SendBody,
  me: { id: string; full_name: string },
  extras: { file?: ChatFile | null; reply?: Message["reply_to"]; mentions?: Message["mentions"] },
  now: Date = new Date(),
): Message {
  return {
    id: `pending:${body.client_id}`,
    body: body.text,
    sender: { id: me.id, full_name: me.full_name, initials: "", kind: "" },
    mine: true,
    system: false,
    attachment: extras.file ?? null,
    created_at: now.toISOString(),
    client_id: body.client_id,
    reply_to: extras.reply ?? null,
    forwarded: false,
    mentions: extras.mentions ?? [],
    edited: false,
    deleted: false,
    reactions: [],
    link_preview: null,
    receipt: null,
    can_delete: false,
  };
}

/** A message waiting in the offline outbox, shown in its conversation. */
export function fromOutbox(item: MessageItem, me: { id: string; full_name: string }): Message {
  return draftMessage(
    { ...item.body, attachment: null },
    me,
    {
      reply: item.reply ? { ...item.reply, content_type: "", deleted: false } : null,
    },
    new Date(item.sent_at),
  );
}

export type SendState = "sending" | "waiting" | "failed";

/** The messages on their way in this conversation, with how each is doing. */
export function usePendingMessages(conversation: string): {
  messages: Message[];
  state: Record<string, { state: SendState; problem?: string; preview?: string | null }>;
} {
  const { account } = useSession();
  const mine = useSyncExternalStore(
    subscribe,
    () => pending,
    () => pending,
  );
  const outbox = useOutbox().items;
  const me = { id: account.id, full_name: account.full_name };
  const messages: Message[] = [];
  const state: Record<string, { state: SendState; problem?: string; preview?: string | null }> = {};
  for (const item of mine) {
    if (item.conversation !== conversation) continue;
    messages.push(item.message);
    state[item.message.id] = { state: item.status, problem: item.problem, preview: item.preview };
  }
  for (const item of outbox) {
    if (item.kind !== "message" || item.conversation !== conversation) continue;
    const message = fromOutbox(item, me);
    if (state[message.id]) continue;
    messages.push(message);
    state[message.id] = {
      state: item.status === "waiting" ? "waiting" : "failed",
      problem: item.problem,
    };
  }
  return { messages, state };
}

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

/** send(body, extras): shown at once, then sent. retry(clientId) and discard(clientId) for
 * one that didn't go. */
export function useSender(conversation: string, title: string) {
  const client = useQueryClient();
  const { account } = useSession();
  const me = { id: account.id, full_name: account.full_name };

  async function go(item: Pending) {
    try {
      const message = await sendMessage(conversation, item.body);
      addToThread(client, conversation, message);
      update(item.body.client_id, null);
      void client.invalidateQueries({ queryKey: ["school", "messages", "list"] });
    } catch (failure) {
      if (isOfflineError(failure) && !item.body.attachment) {
        // No connection: it waits on this phone and goes when the connection is back.
        try {
          await put(
            queueMessage(
              conversation,
              title,
              {
                text: item.body.text,
                reply_to: item.body.reply_to ?? null,
                mentions: item.body.mentions ?? [],
                client_id: item.body.client_id,
              },
              item.message.reply_to
                ? {
                    id: item.message.reply_to.id,
                    sender: item.message.reply_to.sender,
                    body: item.message.reply_to.body,
                  }
                : null,
            ),
          );
          update(item.body.client_id, null);
          return;
        } catch {
          // The phone can't keep it: show it as not sent.
        }
      }
      update(item.body.client_id, { status: "failed", problem: problemOf(failure) });
    }
  }

  return {
    send(
      body: Omit<SendBody, "client_id">,
      extras: {
        file?: ChatFile | null;
        preview?: string | null;
        reply?: Message["reply_to"];
        mentions?: Message["mentions"];
      } = {},
    ) {
      const full: SendBody = { ...body, client_id: newClientId() };
      const item: Pending = {
        conversation,
        body: full,
        message: draftMessage(full, me, extras),
        status: "sending",
        preview: extras.preview ?? null,
      };
      set([...pending, item]);
      void go(item);
    },
    retry(clientId: string) {
      const item = pending.find((entry) => entry.body.client_id === clientId);
      if (item) {
        update(clientId, { status: "sending", problem: undefined });
        void go({ ...item, status: "sending" });
        return;
      }
      // One the outbox tried and the API refused: back in the queue.
      void itemFor<MessageItem>(messageKey(clientId)).then((found) => {
        if (!found) return;
        void put({ ...found, status: "waiting", problem: undefined }).then(() => flush(client));
      });
    },
    discard(clientId: string) {
      update(clientId, null);
      void drop(messageKey(clientId));
    },
  };
}
