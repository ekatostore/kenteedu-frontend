/** Live updates: what needs no React (tested in live.test.ts). */

/** Wait before reconnecting: 1 s, 2 s, 4 s … up to 30 s. */
export function backoff(attempt: number): number {
  return Math.min(30_000, 1000 * 2 ** Math.max(0, attempt));
}

export interface TypingPerson {
  id: string;
  name: string;
}

export type LiveEvent =
  | { kind: "message"; conversation: string }
  // C1: ticks changed (delivered, read), or a message was edited, deleted, reacted to, pinned
  | { kind: "receipt"; conversation: string }
  | { kind: "changed"; conversation: string }
  | { kind: "typing"; conversation: string; person: TypingPerson }
  | { kind: "notification"; event?: string }
  | { kind: "hello" }
  | { kind: "pong" };

/** The queries to refresh for a pushed event (the app refetches them through /api). */
export function queriesFor(event: LiveEvent): (readonly string[])[] {
  if (event.kind === "message") {
    return [
      ["school", "messages", "thread", event.conversation],
      ["school", "messages", "list"],
      ["school", "notifications"],
    ];
  }
  if (event.kind === "receipt") return [["school", "messages", "thread", event.conversation]];
  if (event.kind === "changed") {
    return [
      ["school", "messages", "thread", event.conversation],
      ["school", "messages", "list"],
    ];
  }
  if (event.kind === "notification") return [["school", "notifications"]];
  return [];
}

export function parseEvent(text: string): LiveEvent | null {
  try {
    const data = JSON.parse(text) as { kind?: unknown };
    return typeof data.kind === "string" ? (data as LiveEvent) : null;
  } catch {
    return null;
  }
}

// --- who is typing (C1) ------------------------------------------------------------------------

/** conversation → person id → { name, until (ms) } */
export type Typing = Record<string, Record<string, { name: string; until: number }>>;

/** Someone is typing: shown for a few seconds unless they keep typing. */
export function addTyping(
  state: Typing,
  conversation: string,
  person: TypingPerson,
  now: number,
  showFor = 6_000,
): Typing {
  return {
    ...state,
    [conversation]: {
      ...state[conversation],
      [person.id]: { name: person.name, until: now + showFor },
    },
  };
}

/** A message arrived: whoever was typing there has sent it. */
export function clearTyping(state: Typing, conversation: string): Typing {
  if (!state[conversation]) return state;
  const next = { ...state };
  delete next[conversation];
  return next;
}

/** Drop whoever stopped typing. */
export function pruneTyping(state: Typing, now: number): Typing {
  const next: Typing = {};
  for (const [conversation, people] of Object.entries(state)) {
    const kept = Object.fromEntries(
      Object.entries(people).filter(([, entry]) => entry.until > now),
    );
    if (Object.keys(kept).length > 0) next[conversation] = kept;
  }
  return next;
}

/** Who is typing (only those still typing at `now`, when given). */
export function typingNames(state: Typing, conversation: string, now?: number): string[] {
  return Object.values(state[conversation] ?? {})
    .filter((entry) => now === undefined || entry.until > now)
    .map((entry) => entry.name);
}
