"use client";

import { forgetPushHere } from "@/features/notifications/push";

import { forget } from "./store";

export async function leaveDevice(): Promise<void> {
  await Promise.allSettled([forgetPushHere(), forget()]);
}
