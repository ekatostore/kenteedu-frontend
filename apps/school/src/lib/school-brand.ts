import { headers } from "next/headers";

/**
 * Server code only (it reads the request's headers). The school behind this address, for the installed app's name and icon (P1). Asked of the
 * API from the server, the same way the browser's /api requests are forwarded (the API finds
 * the school from X-Forwarded-Host). Null when it can't be reached: the app then uses the
 * product's name.
 */
export interface SchoolBrand {
  name: string;
  initial: string;
  primary: string | null;
}

function apiOrigin(): string | null {
  const value =
    process.env.API_ORIGIN ?? (process.env.VERCEL ? undefined : "http://localhost:8000");
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
}

const HEX = /^#[0-9a-f]{6}$/i;

export async function schoolBrand(): Promise<SchoolBrand | null> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const origin = apiOrigin();
  if (!host || !origin) return null;
  try {
    const response = await fetch(`${origin}/api/v1/auth/school/`, {
      headers: { Accept: "application/json", "X-Forwarded-Host": host },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      name?: unknown;
      initial?: unknown;
      colours?: { primary?: unknown } | null;
    };
    if (typeof data.name !== "string" || !data.name) return null;
    const primary = data.colours?.primary;
    return {
      name: data.name,
      initial: typeof data.initial === "string" && data.initial ? data.initial : data.name[0]!,
      primary: typeof primary === "string" && HEX.test(primary) ? primary : null,
    };
  } catch {
    return null;
  }
}
