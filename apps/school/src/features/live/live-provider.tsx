"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";

import { api } from "@/lib/api";

import {
  addTyping,
  backoff,
  clearTyping,
  parseEvent,
  pruneTyping,
  queriesFor,
  typingNames,
  type Typing,
} from "./live";

interface LiveValue {
  connected: boolean;
  /** Tell the others in a conversation that you're typing (dropped when not connected). */
  send: (data: object) => void;
}

const Live = createContext<LiveValue>({ connected: false, send: () => undefined });

/** Whether the live connection is open (polling can slow down while it is). */
export function useLiveConnected(): boolean {
  return use(Live).connected;
}

// Who is typing where (C1): a small store outside React, so only the conversation re-renders.
let typing: Typing = {};
const listeners = new Set<() => void>();
const changed = () => {
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

let pruneTimer: number | undefined;

/** Someone typed: keep them for a few seconds, then let them go (and tell the screen). */
function noteTyping(conversation: string, person: { id: string; name: string }) {
  const now = Date.now();
  typing = addTyping(pruneTyping(typing, now), conversation, person, now);
  changed();
  window.clearTimeout(pruneTimer);
  pruneTimer = window.setTimeout(function prune() {
    typing = pruneTyping(typing, Date.now());
    changed();
    if (Object.keys(typing).length > 0) pruneTimer = window.setTimeout(prune, 1_000);
  }, 1_000);
}

/** The names of the people typing in a conversation right now. */
export function useTyping(conversation: string): string[] {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => typing,
    () => typing,
  );
  return typingNames(snapshot, conversation);
}

/** A function that says "I'm typing" in this conversation, at most every few seconds. */
export function useSendTyping(conversation: string, every = 3_000): () => void {
  const { send } = use(Live);
  const last = useRef(0);
  return () => {
    const now = Date.now();
    if (now - last.current < every) return;
    last.current = now;
    send({ type: "typing", conversation });
  };
}

const ticketSchema = z.object({ url: z.string().nullable() });

/** Keeps a WebSocket open to the API (apps/live) while someone is signed in. Each push says
 * what changed; the matching queries are refreshed through /api as usual. With live updates
 * off, or the connection down, the app goes on polling. The pings every 25 seconds also keep
 * you "online" for the people you chat with (C1). */
export function LiveProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const [value] = useState<Omit<LiveValue, "connected">>(() => ({
    send: (data: object) => {
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
    },
  }));

  useEffect(() => {
    let socket: WebSocket | null = null;
    let stopped = false;
    let attempt = 0;
    let retry: number | undefined;
    let ping: number | undefined;

    const later = () => {
      if (stopped) return;
      retry = window.setTimeout(open, backoff(attempt));
      attempt += 1;
    };

    async function open() {
      if (stopped || typeof WebSocket === "undefined") return;
      let url: string | null;
      try {
        url = (await api.get("v1/live/ticket/", { schema: ticketSchema })).url;
      } catch {
        later();
        return;
      }
      if (!url || stopped) return; // live updates are off: keep polling
      socket = new WebSocket(url);
      socketRef.current = socket;
      socket.onopen = () => {
        attempt = 0;
        setConnected(true);
        ping = window.setInterval(() => socket?.send(JSON.stringify({ type: "ping" })), 25_000);
      };
      socket.onmessage = (message) => {
        const event = parseEvent(String(message.data));
        if (!event) return;
        if (event.kind === "typing") {
          noteTyping(event.conversation, event.person);
          return;
        }
        if (event.kind === "message") {
          typing = clearTyping(typing, event.conversation);
          changed();
        }
        for (const queryKey of queriesFor(event)) void client.invalidateQueries({ queryKey });
      };
      socket.onclose = () => {
        setConnected(false);
        window.clearInterval(ping);
        socket = null;
        socketRef.current = null;
        later();
      };
    }

    void open();
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      window.clearInterval(ping);
      socket?.close();
      socketRef.current = null;
    };
  }, [client]);

  return <Live.Provider value={{ connected, send: value.send }}>{children}</Live.Provider>;
}
