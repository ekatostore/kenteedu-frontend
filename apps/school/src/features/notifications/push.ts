"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, apiRequest } from "@/lib/api";

const statusSchema = z.object({
  available: z.boolean(),
  public_key: z.string(),
  devices: z.number(),
  this_device: z.boolean(),
});

export type PushStatus = z.infer<typeof statusSchema>;

const PUSH_OWNER = "kenteedu.push.owner";
const pushKey = ["school", "notifications", "push"] as const;

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(base64url.length / 4) * 4, "=");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

async function registration(): Promise<ServiceWorkerRegistration | undefined> {
  if (!pushSupported()) return undefined;
  return (await navigator.serviceWorker.getRegistration("/")) ?? undefined;
}

export async function browserSubscription(): Promise<PushSubscription | null> {
  return (await (await registration())?.pushManager.getSubscription()) ?? null;
}

function remember(owner: string | null) {
  try {
    if (owner) localStorage.setItem(PUSH_OWNER, owner);
    else localStorage.removeItem(PUSH_OWNER);
  } catch {}
}

function pushOwner(): string | null {
  try {
    return localStorage.getItem(PUSH_OWNER);
  } catch {
    return null;
  }
}

async function send(subscription: PushSubscription): Promise<PushStatus> {
  const json = subscription.toJSON();
  return api.post(
    "v1/notifications/push/",
    { endpoint: json.endpoint, keys: json.keys },
    { schema: statusSchema },
  );
}

export async function turnOn(publicKey: string, owner: string): Promise<PushStatus> {
  const found = await registration();
  if (!found) throw new Error("Reload the page and try again: the app isn’t ready yet.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notifications are blocked for this site. Allow them in the browser’s site settings, then try again."
        : "Notifications weren’t allowed.",
    );
  }
  const key = keyBytes(publicKey);
  let subscription = await found.pushManager.getSubscription();
  if (subscription) {
    const current = subscription.options.applicationServerKey;
    const same =
      current !== null &&
      new Uint8Array(current).length === key.length &&
      new Uint8Array(current).every((byte, index) => byte === key[index]);
    if (!same) {
      await subscription.unsubscribe();
      subscription = null;
    }
  }
  subscription ??= await found.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  const status = await send(subscription);
  remember(owner);
  return status;
}

export async function turnOff(): Promise<void> {
  const subscription = await browserSubscription();
  if (subscription) {
    try {
      await apiRequest("v1/notifications/push/", {
        method: "DELETE",
        body: { endpoint: subscription.endpoint },
      });
    } catch {}
    await subscription.unsubscribe().catch(() => false);
  }
  remember(null);
}

export async function forgetPushHere(): Promise<void> {
  const subscription = await browserSubscription().catch(() => null);
  await subscription?.unsubscribe().catch(() => false);
  remember(null);
}

export async function reattach(owner: string): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const subscription = await browserSubscription();
  if (!subscription) return;
  if (pushOwner() !== owner) {
    await subscription.unsubscribe().catch(() => false);
    remember(null);
    return;
  }
  const status = await api.get("v1/notifications/push/", {
    query: { endpoint: subscription.endpoint },
    schema: statusSchema,
  });
  if (status.available && !status.this_device) await send(subscription);
}

export function usePushStatus() {
  return useQuery({
    queryKey: pushKey,
    queryFn: async ({ signal }) => {
      const subscription = await browserSubscription().catch(() => null);
      return api.get("v1/notifications/push/", {
        query: { endpoint: subscription?.endpoint },
        schema: statusSchema,
        signal,
      });
    },
    retry: false,
  });
}

export function usePushChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      change: { on: true; publicKey: string; owner: string } | { on: false },
    ): Promise<void> => {
      if (change.on) await turnOn(change.publicKey, change.owner);
      else await turnOff();
    },
    onSettled: () => client.invalidateQueries({ queryKey: pushKey }),
  });
}

export function useSendTestPush() {
  return useMutation({
    mutationFn: () => api.post("v1/notifications/push/test/"),
  });
}
