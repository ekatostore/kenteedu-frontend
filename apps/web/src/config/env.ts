import { z } from "zod";

/**
 * Public (browser-safe) environment variables, validated once at start-up.
 *
 * - `next.config.ts` imports this file, so a missing or malformed value fails
 *   `next build` instead of shipping a broken site.
 * - Each variable is read as a literal `process.env.NEXT_PUBLIC_*` expression so
 *   Next.js can inline it into client bundles. Do not read them dynamically.
 * - Never put secrets here. Server-only variables will live in `env.server.ts`.
 */

const hostWithOptionalPort =
  /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?::\d{1,5})?$/i;

const httpUrl = z.url({ protocol: /^https?$/ });

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "test", "preview", "production"]),
  NEXT_PUBLIC_SITE_URL: httpUrl,
  NEXT_PUBLIC_API_URL: httpUrl,
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN: z
    .string()
    .regex(
      hostWithOptionalPort,
      "Use a bare domain such as schools.example.com (no protocol, no path).",
    ),
  NEXT_PUBLIC_API_MOCKS: z.enum(["true", "false"], {
    error: 'NEXT_PUBLIC_API_MOCKS must be "true" or "false".',
  }),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

function withHttps(host: string | undefined): string | undefined {
  return host ? `https://${host}` : undefined;
}

/**
 * Which environment this build is for. An explicit NEXT_PUBLIC_APP_ENV wins (CI sets "test"
 * so end-to-end runs keep the ?mock= switches and noindex); then Vercel's environment name;
 * then NODE_ENV — which `next build` sets to "production".
 */
const appEnv =
  process.env.NEXT_PUBLIC_APP_ENV ??
  process.env.NEXT_PUBLIC_VERCEL_ENV ??
  process.env.NODE_ENV ??
  "development";
const isLocal = appEnv === "development" || appEnv === "test";

const rawEnv = {
  NEXT_PUBLIC_APP_ENV: appEnv,
  NEXT_PUBLIC_SITE_URL:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (appEnv === "production"
      ? withHttps(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL)
      : withHttps(process.env.NEXT_PUBLIC_VERCEL_URL)) ??
    (isLocal ? "http://localhost:3000" : undefined),
  NEXT_PUBLIC_API_URL:
    process.env.NEXT_PUBLIC_API_URL ?? (isLocal ? "http://localhost:8000/api" : undefined),
  // Locally, schools are served by the school app (apps/school) on port 3002.
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN:
    process.env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN ?? (isLocal ? "localhost:3002" : undefined),
  // Forms use built-in stand-ins instead of the API: on by default outside production so the
  // site and its tests work without the API running. Production always uses the real API.
  NEXT_PUBLIC_API_MOCKS:
    appEnv === "production" ? "false" : (process.env.NEXT_PUBLIC_API_MOCKS ?? "true"),
};

const parsed = publicEnvSchema.safeParse(rawEnv);

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables:\n${z.prettifyError(parsed.error)}\n` +
      "Copy .env.example to .env.local (or set the values in Vercel) and try again.",
  );
}

export const env: Readonly<PublicEnv> = Object.freeze(parsed.data);

export const isProduction = env.NEXT_PUBLIC_APP_ENV === "production";

/** True when forms should use their stand-ins instead of calling the API (never in production). */
export const apiMocksEnabled = env.NEXT_PUBLIC_API_MOCKS === "true";
