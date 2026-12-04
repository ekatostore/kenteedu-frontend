"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, apiRequest } from "@/lib/api";

/**
 * Phone notifications (Web Push, P1). The browser subscribes at its push service with the
 * API's public key; the API sends each notification there when the person's settings say
 * "Phone". Works in Chrome, Edge, Firefox and Samsung Internet; on iPhone and iPad only in
 * the app added to the Home Screen (iOS 16.4 and later).
 */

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

/** The VAPID public key (base64url) as the bytes pushManager.subscribe wants. */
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
  } catch {
    // private mode
  }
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

/** Ask for permission (from a tap), subscribe this browser and tell the API. */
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
    // Made with another key (KenteEdu changed it): start again.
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

/** Stop on this device (the API forgets it; the browser drops the subscription). */
export async function turnOff(): Promise<void> {
  const subscription = await browserSubscription();
  if (subscription) {
    try {
      await apiRequest("v1/notifications/push/", {
        method: "DELETE",
        body: { endpoint: subscription.endpoint },
      });
    } catch {
      // Offline: the push service tells the API it's gone on the next send.
    }
    await subscription.unsubscribe().catch(() => false);
  }
  remember(null);
}

/** Sign-out: the browser stops taking this person's notifications (the API already drops the
 * device's subscription when the sign-in ends). */
export async function forgetPushHere(): Promise<void> {
  const subscription = await browserSubscription().catch(() => null);
  await subscription?.unsubscribe().catch(() => false);
  remember(null);
}

/**
 * On start: if this person turned push on here and the API lost it (the sign-in expired and
 * they signed in again), send it again. Someone else's leftover subscription is dropped, so
 * the next person on a shared phone only gets notifications once they turn them on.
 */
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
