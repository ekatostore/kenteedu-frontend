import { sentryOptions } from "@repo/api/monitoring";
import * as Sentry from "@sentry/nextjs";

const settings = {
  app: "console",
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment:
    process.env.NEXT_PUBLIC_APP_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
} as const;

/** Error monitoring on the server (Node.js and edge): off until NEXT_PUBLIC_SENTRY_DSN is set. */
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" || process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(sentryOptions(settings));
  }
}

export const onRequestError = Sentry.captureRequestError;
