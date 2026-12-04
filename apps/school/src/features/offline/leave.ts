"use client";

import { forgetPushHere } from "@/features/notifications/push";

import { forget } from "./store";

/** Signing out on this device (P1): its saved registers, scores and copies go, and it stops
 * taking this person's phone notifications. */
export async function leaveDevice(): Promise<void> {
  await Promise.allSettled([forgetPushHere(), forget()]);
}
