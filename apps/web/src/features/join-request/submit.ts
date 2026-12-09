import { z } from "zod";

import { apiMocksEnabled } from "@/config/env";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { delay, devMockMode } from "@/lib/dev-mock";

import type { JoinRequest, JoinRequestField } from "./schema";

const apiFieldMap: Record<string, JoinRequestField> = {
  "school.name": "schoolName",
  "school.type": "schoolType",
  "school.region": "region",
  "school.city": "city",
  "school.student_band": "studentBand",
  "school.campuses": "campuses",
  "school.website": "website",
  "contact.full_name": "fullName",
  "contact.role": "role",
  "contact.phone": "phone",
  "contact.email": "email",
  "contact.whatsapp_ok": "whatsapp",
  "needs.plan": "plan",
  "needs.optional_modules": "modules",
  "needs.current_system": "currentSystem",
  "needs.start_term": "startTerm",
  "call.method": "contactMethod",
  "call.preferred_date": "preferredDate",
  "call.preferred_time": "preferredTime",
  "call.notes": "notes",
  consent: "consent",
};

export function fromApiField(path: string): JoinRequestField | null {
  return apiFieldMap[path] ?? null;
}

export type ConfirmationChannel = "sms" | "email";

export interface JoinRequestReceipt {
  reference: string;
  confirmationChannels?: readonly ConfirmationChannel[];
}

const receiptSchema = z
  .object({
    reference: z.string().min(1),
    confirmation_channels: z.array(z.enum(["sms", "email"])).optional(),
  })
  .transform(({ reference, confirmation_channels }): JoinRequestReceipt => ({
    reference,
    confirmationChannels: confirmation_channels,
  }));

const ALL_CHANNELS: readonly ConfirmationChannel[] = ["sms", "email"];

export function confirmationLabel(
  channels: readonly ConfirmationChannel[] | undefined,
): string | null {
  const sms = channels?.includes("sms") ?? false;
  const email = channels?.includes("email") ?? false;
  if (sms && email) return "Confirmation sent by SMS and email";
  if (sms) return "Confirmation sent by SMS";
  if (email) return "Confirmation sent by email";
  return null;
}

interface SubmitContext {
  honeypot: string;
  elapsedMs: number;
  signal?: AbortSignal;
}

const MIN_FILL_TIME_MS = 3_000;

export function toApiPayload(data: JoinRequest) {
  return {
    school: {
      name: data.schoolName,
      type: data.schoolType,
      region: data.region,
      city: data.city,
      student_band: data.studentBand,
      campuses: data.campuses,
      website: data.website ?? null,
    },
    contact: {
      full_name: data.fullName,
      role: data.role,
      phone: data.phone,
      email: data.email,
      whatsapp_ok: data.whatsapp,
    },
    needs: {
      plan: data.plan,
      optional_modules: data.modules,
      current_system: data.currentSystem ?? null,
      start_term: data.startTerm ?? null,
    },
    call: {
      method: data.contactMethod,
      preferred_date: data.preferredDate ?? null,
      preferred_time: data.preferredTime,
      notes: data.notes || null,
    },
    consent: data.consent,
  };
}

function toMeta({ honeypot, elapsedMs }: Pick<SubmitContext, "honeypot" | "elapsedMs">) {
  return { honeypot, elapsed_ms: Math.max(0, Math.round(elapsedMs)) };
}

function fakeReference(): string {
  const number = String(Math.floor(Math.random() * 9000) + 1000);
  return `REQ-${new Date().getFullYear()}-${number}`;
}

export async function submitJoinRequest(
  data: JoinRequest,
  { honeypot, elapsedMs, signal }: SubmitContext,
): Promise<JoinRequestReceipt> {
  if (honeypot.trim() !== "" || elapsedMs < MIN_FILL_TIME_MS) {
    await delay(800, signal);
    return { reference: fakeReference(), confirmationChannels: ALL_CHANNELS };
  }

  if (!apiMocksEnabled) {
    return api.post(
      endpoints.onboarding.createRequest,
      { ...toApiPayload(data), meta: toMeta({ honeypot, elapsedMs }) },
      { schema: receiptSchema, signal },
    );
  }

  await delay(1_200, signal);

  const mode = devMockMode();
  if (mode === "error") {
    throw new ApiError({
      status: 503,
      code: "mock_unavailable",
      message: "We couldn’t send your request just now. Your answers are saved — please try again.",
    });
  }
  if (mode === "field-error") {
    throw new ApiError({
      status: 400,
      code: "mock_validation",
      message: "Please check the highlighted fields.",
      fieldErrors: { "contact.email": ["This email has already been used for another request."] },
    });
  }

  return { reference: fakeReference(), confirmationChannels: ALL_CHANNELS };
}
