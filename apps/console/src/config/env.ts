import { z } from "zod";

/**
 * Public (browser-safe) environment variables for the console, validated at start-up.
 * `next.config.ts` imports this file, so a bad value fails `next build`.
 *
 * Read each one as a literal `process.env.NEXT_PUBLIC_*` so Next.js can inline it.
 * The API's address is server-only (API_ORIGIN in next.config.ts): the browser always
 * calls /api on the console's own address.
 */

const hostWithOptionalPort =
  /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?::\d{1,5})?$/i;

const schema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "test", "preview", "production"]),
  /** Schools live at <subdomain>.<this>, e.g. kenteedu.com. */
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN: z
    .string()
    .regex(hostWithOptionalPort, "Use a bare domain such as kenteedu.com (no protocol, no path)."),
  /** Shown in the sidebar footer: "Production · v2026.11.2". */
  NEXT_PUBLIC_APP_VERSION: z.string().max(40),
});

export type ConsoleEnv = z.infer<typeof schema>;

const appEnv =
  process.env.NEXT_PUBLIC_APP_ENV ??
  process.env.NEXT_PUBLIC_VERCEL_ENV ??
  process.env.NODE_ENV ??
  "development";
const isLocal = appEnv === "development" || appEnv === "test";

const parsed = schema.safeParse({
  NEXT_PUBLIC_APP_ENV: appEnv,
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN:
    process.env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN ?? (isLocal ? "localhost:3000" : undefined),
  NEXT_PUBLIC_APP_VERSION:
    process.env.NEXT_PUBLIC_APP_VERSION ??
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
    "local",
});

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables:\n${z.prettifyError(parsed.error)}\n` +
      "Copy .env.example to .env.local (or set the values in Vercel) and try again.",
  );
}

export const env: Readonly<ConsoleEnv> = Object.freeze(parsed.data);

/** "Production", "Preview"... for the badge in the top bar. */
export const environmentLabel: Record<ConsoleEnv["NEXT_PUBLIC_APP_ENV"], string> = {
  production: "Production",
  preview: "Preview",
  development: "Development",
  test: "Test",
};
