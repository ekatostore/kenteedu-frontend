import { sentryOptions } from "@repo/api/monitoring";
import * as Sentry from "@sentry/nextjs";

const settings = {
  app: "console",
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment:
    process.env.NEXT_PUBLIC_APP_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
} as const;

/** Error monitoring in the browser: off until NEXT_PUBLIC_SENTRY_DSN is set. */
Sentry.init(sentryOptions(settings));

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
