/**
 * Sign-in API calls. Every function is a stub until the Django endpoints exist.
 *
 * Dev and preview only: add ?mock=<mode> to the URL to try the failure paths.
 *   ?mock=error   — the service is unreachable (every call)
 *   ?mock=invalid — wrong email/phone or password
 *   ?mock=locked  — too many attempts
 * The demo one-time code is 123456.
 */
import { ApiError } from "@/lib/api/errors";
import { delay, devMockMode } from "@/lib/dev-mock";
import { formatGhanaPhone, toE164GhanaPhone, type Region } from "@/lib/ghana";
import { schoolUrl } from "@/lib/tenant";

export interface School {
  slug: string;
  name: string;
  town: string;
  region: Region;
}

export interface SignInResult {
  /** Where to send the person next: their school's dashboard. */
  redirectTo: string;
}

export interface CodeSent {
  /** Masked phone number, e.g. "024 ••• ••20". */
  sentTo: string;
  resendAfterSeconds: number;
}

interface CallOptions {
  signal?: AbortSignal;
}

// TODO(backend): remove the demo schools once the lookup endpoint is live.
const DEMO_SCHOOLS: readonly School[] = [
  { slug: "northbridge", name: "Northbridge Academy", town: "East Legon", region: "Greater Accra" },
  { slug: "accragrace", name: "Accra Grace Academy", town: "Madina", region: "Greater Accra" },
  { slug: "temahills", name: "Tema Hills School", town: "Tema", region: "Greater Accra" },
  { slug: "kumasiroyal", name: "Kumasi Royal College", town: "Kumasi", region: "Ashanti" },
];

export const DEMO_CODE = "123456";

const SERVICE_UNAVAILABLE = new ApiError({
  status: 503,
  code: "service_unavailable",
  message: "We can’t reach the sign-in service right now. Check your connection and try again.",
});

function failIfServiceDown() {
  if (devMockMode() === "error") throw SERVICE_UNAVAILABLE;
}

function failIfCredentialsRejected() {
  const mode = devMockMode();
  if (mode === "invalid") {
    throw new ApiError({
      status: 401,
      code: "invalid_credentials",
      message: "The email, phone number or password is incorrect.",
    });
  }
  if (mode === "locked") {
    throw new ApiError({
      status: 429,
      code: "too_many_attempts",
      message: "Too many attempts. Wait 15 minutes, or reset your password.",
    });
  }
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** "+233248135520" → "024 ••• ••20" */
export function maskPhone(e164: string): string {
  const national = formatGhanaPhone(e164);
  return `${national.slice(0, 3)} ••• ••${national.slice(-2)}`;
}

/** Find a school by its exact address (slug). Resolves null if there is none. */
export async function getSchool(
  slug: string,
  { signal }: CallOptions = {},
): Promise<School | null> {
  // TODO(backend): connect to Django endpoint — GET endpoints.schools.lookup?slug=<slug>
  await delay(400, signal);
  failIfServiceDown();
  return DEMO_SCHOOLS.find((school) => school.slug === slug) ?? null;
}

/** Search schools by name or town. At most 8 results. */
export async function searchSchools(
  query: string,
  { signal }: CallOptions = {},
): Promise<School[]> {
  // TODO(backend): connect to Django endpoint — GET endpoints.schools.lookup?q=<query>
  await delay(600, signal);
  failIfServiceDown();
  const words = normalise(query).split(" ").filter(Boolean);
  return DEMO_SCHOOLS.filter((school) => {
    const haystack = normalise(`${school.name} ${school.town} ${school.slug}`);
    return words.every((word) => haystack.includes(word));
  }).slice(0, 8);
}

export async function signInWithPassword(
  school: School,
  credentials: { identifier: string; password: string; remember: boolean },
  { signal }: CallOptions = {},
): Promise<SignInResult> {
  // TODO(backend): connect to Django endpoint — POST endpoints.auth.signIn
  // with { school: school.slug, identifier, password, remember }. The session cookie must be
  // scoped to the school's address; confirm whether sign-in moves to <slug>.<root>/sign-in.
  void credentials;
  await delay(900, signal);
  failIfServiceDown();
  failIfCredentialsRejected();
  return { redirectTo: schoolUrl(school.slug, "/dashboard") };
}

export async function requestSignInCode(
  school: School,
  { phone }: { phone: string },
  { signal }: CallOptions = {},
): Promise<CodeSent> {
  // TODO(backend): connect to Django endpoint — POST endpoints.auth.requestOtp
  // with { school: school.slug, phone }. It should answer the same way whether or not the
  // number has an account, so the form can't be used to discover who is enrolled.
  void school;
  await delay(700, signal);
  failIfServiceDown();
  failIfCredentialsRejected();
  return { sentTo: maskPhone(toE164GhanaPhone(phone) ?? phone), resendAfterSeconds: 30 };
}

export async function verifySignInCode(
  school: School,
  { phone, code }: { phone: string; code: string },
  { signal }: CallOptions = {},
): Promise<SignInResult> {
  // TODO(backend): connect to Django endpoint — POST endpoints.auth.verifyOtp
  // with { school: school.slug, phone, code }.
  void phone;
  await delay(800, signal);
  failIfServiceDown();
  if (code !== DEMO_CODE) {
    throw new ApiError({
      status: 400,
      code: "invalid_code",
      message: "That code isn’t right or has expired. Check the SMS, or send a new code.",
      fieldErrors: { code: ["That code isn’t right or has expired."] },
    });
  }
  return { redirectTo: schoolUrl(school.slug, "/dashboard") };
}

export async function requestPasswordReset(
  school: School,
  { identifier }: { identifier: string },
  { signal }: CallOptions = {},
): Promise<void> {
  // TODO(backend): connect to Django endpoint — POST endpoints.auth.passwordReset
  // with { school: school.slug, identifier }. Emails a link or texts a code; always 202.
  void school;
  void identifier;
  await delay(800, signal);
  failIfServiceDown();
}
