import { ApiError } from "@/lib/api/errors";
import { delay, devMockMode } from "@/lib/dev-mock";

import type { JoinRequest, JoinRequestField } from "./schema";

/** API error paths (see toApiPayload) → form fields, for showing server errors inline. */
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

export interface JoinRequestReceipt {
  /** Reference shown to the school, e.g. "REQ-2026-0148". */
  reference: string;
}

interface SubmitContext {
  /** Value of the hidden honeypot field — only bots fill it in. */
  honeypot: string;
  /** Milliseconds between the form loading and being sent. */
  elapsedMs: number;
  signal?: AbortSignal;
}

/** Faster than any person can fill in the form. */
const MIN_FILL_TIME_MS = 3_000;

/**
 * Shape sent to the API.
 * TODO(backend): align field names with the Django serializer.
 */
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

function fakeReference(): string {
  const number = String(Math.floor(Math.random() * 9000) + 1000);
  return `REQ-${new Date().getFullYear()}-${number}`;
}

/**
 * Send a "Request to join". The platform team is notified when the API receives it.
 *
 * Bots that fill the honeypot or submit impossibly fast get a normal-looking success, so
 * they learn nothing; the request is simply not sent. The API must apply the same checks.
 */
export async function submitJoinRequest(
  data: JoinRequest,
  { honeypot, elapsedMs, signal }: SubmitContext,
): Promise<JoinRequestReceipt> {
  if (honeypot.trim() !== "" || elapsedMs < MIN_FILL_TIME_MS) {
    await delay(800, signal);
    return { reference: fakeReference() };
  }

  // TODO(backend): connect to Django endpoint
  //   return api.post(endpoints.onboarding.createRequest, toApiPayload(data), {
  //     schema: z.object({ reference: z.string() }),
  //     signal,
  //   });
  await delay(1_200, signal);

  const mode = devMockMode(); // ?mock=error or ?mock=field-error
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

  return { reference: fakeReference() };
}
