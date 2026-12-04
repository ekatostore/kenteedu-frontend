import { z } from "zod";

import { api, CONSOLE } from "@/lib/api";

export const staffSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  email: z.string(),
  role: z.string(),
  role_label: z.string(),
  permissions: z.array(z.string()),
  two_step_enabled: z.boolean(),
  last_seen_at: z.string().nullable(),
});

export type Staff = z.infer<typeof staffSchema>;

const signedInSchema = z.object({ staff: staffSchema, csrf_token: z.string() });

export const setupLinkSchema = z.object({
  purpose: z.enum(["invite", "reset_two_step"]),
  email: z.string(),
  full_name: z.string(),
  role: z.string(),
  role_label: z.string(),
  expires_at: z.string(),
  authenticator: z.object({ secret: z.string(), otpauth_uri: z.string() }),
});

export type SetupLink = z.infer<typeof setupLinkSchema>;

export const authEndpoints = {
  csrf: `${CONSOLE}/auth/csrf/`,
  signIn: `${CONSOLE}/auth/sign-in/`,
  signOut: `${CONSOLE}/auth/sign-out/`,
  me: `${CONSOLE}/auth/me/`,
  setupInspect: `${CONSOLE}/auth/setup/inspect/`,
  setupComplete: `${CONSOLE}/auth/setup/complete/`,
} as const;

/** Sets the csrftoken cookie, which every POST needs (sign-in included). */
export async function ensureCsrf(): Promise<void> {
  await api.get(authEndpoints.csrf);
}

export async function signIn(values: {
  email: string;
  password: string;
  code: string;
}): Promise<Staff> {
  await ensureCsrf();
  const result = await api.post(authEndpoints.signIn, values, { schema: signedInSchema });
  return result.staff;
}

export async function signOut(): Promise<void> {
  await ensureCsrf();
  await api.post(authEndpoints.signOut);
}

export function fetchMe(signal?: AbortSignal): Promise<Staff> {
  return api.get(authEndpoints.me, { schema: staffSchema, signal });
}

export async function inspectSetup(token: string): Promise<SetupLink> {
  await ensureCsrf();
  return api.post(authEndpoints.setupInspect, { token }, { schema: setupLinkSchema });
}

export async function completeSetup(values: {
  token: string;
  full_name?: string;
  password: string;
  code: string;
}): Promise<Staff> {
  const result = await api.post(authEndpoints.setupComplete, values, { schema: signedInSchema });
  return result.staff;
}
