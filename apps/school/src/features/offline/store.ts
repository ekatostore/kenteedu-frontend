/**
 * The offline store for the signed-in person (see db.ts). Everything is read and written for
 * the current owner: the account this device last signed in as. Hooks follow changes through
 * subscribe(), across tabs too.
 */

import * as db from "./db";
import { stale, type OutboxItem } from "./outbox";

const OWNER_KEY = "kenteedu.offline.owner";
const USED_KEY = "kenteedu.offline.used";

type Listener = () => void;
const listeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;

function local(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // private mode on some browsers
  }
}

function changed(fromOtherTab = false) {
  for (const listener of listeners) listener();
  if (!fromOtherTab) channel?.postMessage("changed");
}

export function subscribe(listener: Listener): () => void {
  if (!channel && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("kenteedu-offline");
    channel.onmessage = () => changed(true);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// --- who --------------------------------------------------------------------------------------

export function currentOwner(): string | null {
  return local()?.getItem(OWNER_KEY) ?? null;
}

function usedMap(): Record<string, string> {
  try {
    return JSON.parse(local()?.getItem(USED_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

/** Called each time the API confirms who's signed in. */
export function setOwner(owner: string, now = new Date()): void {
  const storage = local();
  if (!storage) return;
  storage.setItem(OWNER_KEY, owner);
  storage.setItem(USED_KEY, JSON.stringify({ ...usedMap(), [owner]: now.toISOString() }));
}

// --- saved copies -----------------------------------------------------------------------------

export async function remember(key: string, value: unknown): Promise<void> {
  const owner = currentOwner();
  if (!owner || !db.available()) return;
  try {
    await db.write("saved", {
      id: `${owner}|${key}`,
      owner,
      key,
      value,
      savedAt: new Date().toISOString(),
    });
  } catch {
    // Full or blocked storage: the app still works online.
  }
}

export async function recall<T>(key: string): Promise<db.SavedRow<T> | undefined> {
  const owner = currentOwner();
  if (!owner || !db.available()) return undefined;
  try {
    return await db.read<db.SavedRow<T>>("saved", `${owner}|${key}`);
  } catch {
    return undefined;
  }
}

// --- the outbox -------------------------------------------------------------------------------

type Stored = OutboxItem & { id: string; owner: string; createdAt: string; updatedAt: string };

export async function items(): Promise<OutboxItem[]> {
  const owner = currentOwner();
  if (!owner || !db.available()) return [];
  try {
    const rows = await db.rowsOf<Stored>("outbox", owner);
    return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function itemFor<T extends OutboxItem>(key: string): Promise<T | undefined> {
  const owner = currentOwner();
  if (!owner || !db.available()) return undefined;
  try {
    return (await db.read<T>("outbox", `${owner}|${key}`)) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Save (or replace) the waiting row for this register or gradebook. */
export async function put(item: OutboxItem): Promise<void> {
  const owner = currentOwner();
  if (!owner) throw new Error("Sign in again to save on this phone.");
  const id = `${owner}|${item.key}`;
  const before = await db.read<Stored>("outbox", id);
  const now = new Date().toISOString();
  await db.write("outbox", {
    ...item,
    id,
    owner,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
  });
  changed();
}

export async function drop(key: string): Promise<void> {
  const owner = currentOwner();
  if (!owner || !db.available()) return;
  await db.remove("outbox", `${owner}|${key}`);
  changed();
}

// --- leaving ----------------------------------------------------------------------------------

/** Sign-out: everything this device kept for the person goes. */
export async function forget(owner = currentOwner()): Promise<void> {
  const storage = local();
  if (owner && db.available()) {
    try {
      await db.removeOwner(owner);
    } catch {
      // Nothing else to do: the browser can't open the store.
    }
  }
  if (storage && owner) {
    const used = usedMap();
    delete used[owner];
    storage.setItem(USED_KEY, JSON.stringify(used));
    if (storage.getItem(OWNER_KEY) === owner) storage.removeItem(OWNER_KEY);
  }
  changed();
}

/** On start: drop what's kept for anyone who hasn't used the app here for 7 days. */
export async function tidy(now = new Date()): Promise<void> {
  if (!db.available()) return;
  const used = usedMap();
  try {
    for (const owner of await db.owners()) {
      if (stale(used[owner], now)) await forget(owner);
    }
  } catch {
    // Try again next start.
  }
}
