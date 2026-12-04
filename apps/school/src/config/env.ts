import { z } from "zod";

/**
 * Public (browser-safe) environment variables for the school app, validated at start-up.
 * `next.config.ts` imports this file, so a bad value fails `next build`.
 *
 * Read each one as a literal `process.env.NEXT_PUBLIC_*` so Next.js can inline it.
 * The API's address is server-only (API_ORIGIN in next.config.ts): the browser always
 * calls /api on the school's own address, and the API finds the school from it.
 */

const hostWithOptionalPort =
  /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?::\d{1,5})?$/i;

const schema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "test", "preview", "production"]),
  /** Schools live at <subdomain>.<this>, e.g. kenteedu.com (localhost on your computer). */
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN: z
    .string()
    .regex(hostWithOptionalPort, "Use a bare domain such as kenteedu.com (no protocol, no path)."),
  /** The marketing site, for "Contact sales" and the terms (https://kenteedu.com). */
  NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }),
});

export type SchoolEnv = z.infer<typeof schema>;

const appEnv =
  process.env.NEXT_PUBLIC_APP_ENV ??
  process.env.NEXT_PUBLIC_VERCEL_ENV ??
  process.env.NODE_ENV ??
  "development";
const isLocal = appEnv === "development" || appEnv === "test";

const parsed = schema.safeParse({
  NEXT_PUBLIC_APP_ENV: appEnv,
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN:
    process.env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN ?? (isLocal ? "localhost" : undefined),
  NEXT_PUBLIC_SITE_URL:
    process.env.NEXT_PUBLIC_SITE_URL ?? (isLocal ? "http://localhost:3000" : undefined),
});

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables:\n${z.prettifyError(parsed.error)}\n` +
      "Copy .env.example to .env.local (or set the values in Vercel) and try again.",
  );
}

export const env: Readonly<SchoolEnv> = Object.freeze(parsed.data);

/** A page on the marketing site, e.g. siteUrl("/terms"). */
export function siteUrl(path: string): string {
  return new URL(path, env.NEXT_PUBLIC_SITE_URL).toString();
}
