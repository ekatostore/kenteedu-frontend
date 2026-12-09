import { z } from "zod";

import { apiMocksEnabled } from "@/config/env";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { delay, devMockMode } from "@/lib/dev-mock";
import { toE164GhanaPhone } from "@/lib/ghana";

import type { ContactField, ContactMessage } from "./schema";

export interface ContactReceipt {
  reference: string;
}

const receiptSchema = z.object({ reference: z.string().min(1) });

interface SubmitContext {
  honeypot: string;
  elapsedMs: number;
  signal?: AbortSignal;
}

const MIN_FILL_TIME_MS = 3_000;

const apiFieldMap: Record<string, ContactField> = {
  full_name: "fullName",
  reply_to: "replyTo",
  school_name: "schoolName",
  topic: "topic",
  message: "message",
};

export function fromApiField(path: string): ContactField | null {
  return apiFieldMap[path] ?? null;
}

export function toApiPayload(data: ContactMessage) {
  const isEmail = data.replyTo.includes("@");
  return {
    full_name: data.fullName,
    reply_channel: isEmail ? "email" : "phone",
    reply_to: isEmail
      ? data.replyTo.toLowerCase()
      : (toE164GhanaPhone(data.replyTo) ?? data.replyTo),
    school_name: data.schoolName || null,
    topic: data.topic,
    message: data.message,
  };
}

function fakeReference(): string {
  const number = String(Math.floor(Math.random() * 9000) + 1000);
  return `MSG-${new Date().getFullYear()}-${number}`;
}

export async function sendContactMessage(
  data: ContactMessage,
  { honeypot, elapsedMs, signal }: SubmitContext,
): Promise<ContactReceipt> {
  if (honeypot.trim() !== "" || elapsedMs < MIN_FILL_TIME_MS) {
    await delay(800, signal);
    return { reference: fakeReference() };
  }

  if (!apiMocksEnabled) {
    return api.post(
      endpoints.contact.createMessage,
      {
        ...toApiPayload(data),
        meta: { honeypot, elapsed_ms: Math.max(0, Math.round(elapsedMs)) },
      },
      { schema: receiptSchema, signal },
    );
  }

  await delay(1_000, signal);

  const mode = devMockMode();
  if (mode === "error") {
    throw new ApiError({
      status: 503,
      code: "mock_unavailable",
      message: "We couldn’t send your message just now. Please try again, or call us instead.",
    });
  }
  if (mode === "field-error") {
    throw new ApiError({
      status: 400,
      code: "validation_error",
      message: "Some answers need attention.",
      fieldErrors: { reply_to: ["We couldn’t deliver to this address. Check it and try again."] },
    });
  }

  return { reference: fakeReference() };
}
