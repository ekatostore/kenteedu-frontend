import { z } from "zod";

import { api } from "@/lib/api";

import {
  accountSchema,
  codeSentSchema,
  invitationSchema,
  passwordCheckSchema,
  schoolBrandSchema,
  signedInSchema,
  signInResultSchema,
  type Account,
  type CodeSent,
  type Invitation,
  type PasswordCheck,
  type SchoolBrand,
  type SignedIn,
  type SignInResult,
} from "./schemas";

/** The school API (backend apps/access/urls.py). Every path answers only on a school's address. */
export const AUTH = "v1/auth";
export const ME = "v1/me";

/** Sets the csrftoken cookie, which every POST needs (sign-in included). */
export async function ensureCsrf(): Promise<void> {
  await api.get(`${AUTH}/csrf/`);
}

export function fetchSchoolBrand(signal?: AbortSignal): Promise<SchoolBrand> {
  return api.get(`${AUTH}/school/`, { schema: schoolBrandSchema, signal });
}

export function fetchMe(signal?: AbortSignal): Promise<Account> {
  return api.get(`${ME}/`, { schema: accountSchema, signal });
}

// --- signing in ------------------------------------------------------------------------------

export async function signIn(values: {
  identifier: string;
  password: string;
  remember: boolean;
}): Promise<SignInResult> {
  await ensureCsrf();
  return api.post(`${AUTH}/sign-in/`, values, { schema: signInResultSchema });
}

export function verifyTwoStep(values: {
  code: string;
  method: "sms" | "totp";
  trust_device: boolean;
}): Promise<SignInResult> {
  return api.post(`${AUTH}/two-step/verify/`, values, { schema: signInResultSchema });
}

/** Text the two-step code again (also how "use a text message instead" starts). */
export function resendTwoStep(): Promise<CodeSent> {
  return api.post(`${AUTH}/two-step/resend/`, undefined, { schema: codeSentSchema });
}

export async function requestCode(phone: string): Promise<CodeSent> {
  await ensureCsrf();
  return api.post(`${AUTH}/code/request/`, { phone }, { schema: codeSentSchema });
}

export function verifyCode(values: {
  phone: string;
  code: string;
  remember: boolean;
}): Promise<SignInResult> {
  return api.post(`${AUTH}/code/verify/`, values, { schema: signInResultSchema });
}

export async function signOut(): Promise<void> {
  await ensureCsrf();
  await api.post(`${AUTH}/sign-out/`);
}

// --- invitations (screen 09) -------------------------------------------------------------------

export async function inspectInvitation(token: string): Promise<Invitation> {
  await ensureCsrf();
  return api.post(`${AUTH}/invitation/inspect/`, { token }, { schema: invitationSchema });
}

export function acceptInvitation(values: {
  token: string;
  full_name: string;
  password: string;
  confirm_password: string;
  enable_two_step: boolean;
  accept_terms: boolean;
}): Promise<SignedIn> {
  return api.post(`${AUTH}/invitation/accept/`, values, { schema: signedInSchema });
}

// --- forgot and reset password (screens 10 and 11) -------------------------------------------

const resetSentSchema = z.object({
  channel: z.enum(["email", "sms"]),
  sent_to: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  expires_in_seconds: z.number().optional(),
  resend_after_seconds: z.number().optional(),
});

export type ResetSent = z.infer<typeof resetSentSchema>;

export async function requestReset(values: {
  identifier: string;
  channel: "email" | "sms";
}): Promise<ResetSent> {
  await ensureCsrf();
  return api.post(`${AUTH}/password-reset/`, values, { schema: resetSentSchema });
}

/** Swap the texted reset code for the token that "set a new password" needs. */
export async function verifyResetCode(values: { phone: string; code: string }): Promise<string> {
  const result = await api.post(`${AUTH}/password-reset/verify-code/`, values, {
    schema: z.object({ token: z.string() }),
  });
  return result.token;
}

export async function inspectReset(token: string): Promise<{ account: string; full_name: string }> {
  await ensureCsrf();
  return api.post(
    `${AUTH}/password-reset/inspect/`,
    { token },
    { schema: z.object({ account: z.string(), full_name: z.string() }) },
  );
}

export function checkResetPassword(
  password: string,
  token: string,
  signal?: AbortSignal,
): Promise<PasswordCheck> {
  return api.post(
    `${AUTH}/password-reset/check/`,
    { password, token },
    { schema: passwordCheckSchema, signal },
  );
}

export function completeReset(values: {
  token: string;
  new_password: string;
  confirm_password: string;
  sign_out_other_devices: boolean;
}): Promise<void> {
  return api.post(`${AUTH}/password-reset/complete/`, values).then(() => undefined);
}
