import { z } from "zod";

const hostWithOptionalPort =
  /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?::\d{1,5})?$/i;

const schema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "test", "preview", "production"]),
  NEXT_PUBLIC_TENANT_ROOT_DOMAIN: z
    .string()
    .regex(hostWithOptionalPort, "Use a bare domain such as kenteedu.com (no protocol, no path)."),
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

export const environmentLabel: Record<ConsoleEnv["NEXT_PUBLIC_APP_ENV"], string> = {
  production: "Production",
  preview: "Preview",
  development: "Development",
  test: "Test",
};
