import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// Importing the env module validates every public variable at build time.
import "./src/config/env";

/**
 * Where the Django API is (server-only; never sent to the browser). The school app forwards
 * /api/* there, so the browser only ever talks to the school's own address
 * (northbridge.kenteedu.com): the session and CSRF cookies belong to that school alone, and no
 * CORS is needed. The API finds the school from X-Forwarded-Host, which the forwarding adds
 * (backend apps/tenancy/middleware.py; USE_X_FORWARDED_HOST).
 *
 * Locally it defaults to the API on port 8000. On Vercel it must be set (preview and
 * production), so a deployment never silently talks to the wrong API.
 */
function apiOrigin(): string {
  const value =
    process.env.API_ORIGIN ?? (process.env.VERCEL ? undefined : "http://localhost:8000");
  if (!value) {
    throw new Error("Set API_ORIGIN (e.g. https://api.example.com) in the Vercel project.");
  }
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol) || url.pathname !== "/") {
    throw new Error("API_ORIGIN is just the API's origin, e.g. https://api.example.com");
  }
  return url.origin;
}

const origin = apiOrigin();
// Live chat (apps/live): the browser opens a WebSocket straight to the API.
const liveOrigin = origin.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV === "development";
// Error monitoring (Sentry): where the browser sends errors, when NEXT_PUBLIC_SENTRY_DSN is set.
const sentryOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SENTRY_DSN
      ? ` ${new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin}`
      : "";
  } catch {
    return "";
  }
})();
const isVercelPreview = process.env.VERCEL_ENV === "preview";
const vercelToolbar = isVercelPreview ? " https://vercel.live" : "";

/**
 * Content Security Policy. Every API call (and the school's logo) goes through /api on this
 * origin; the one exception is the live WebSocket to the API itself. img-src allows data:
 * for the authenticator QR code; media-src allows blob: to play back a voice note before
 * it's sent (C1).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelToolbar}`,
  `style-src 'self' 'unsafe-inline'${vercelToolbar}`,
  // The API's own address: newsletter pictures, as the emails show them.
  `img-src 'self' data: blob: ${origin}${isVercelPreview ? " https://vercel.live https://vercel.com" : ""}`,
  "media-src 'self' blob:",
  `font-src 'self'${isVercelPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self' ${liveOrigin}${sentryOrigin}${isDev ? " ws:" : ""}${
    isVercelPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""
  }`,
  `frame-src ${isVercelPreview ? "https://vercel.live" : "'none'"}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Invitation and reset links carry a one-time token in the address: never send it on.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // The microphone for chat voice notes (C1), on this site only.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" },
  // A school's private app: never in search results.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Names the service worker's caches (public/sw.js), so each deployment starts fresh.
  env: {
    NEXT_PUBLIC_APP_BUILD:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36),
  },
  poweredByHeader: false,
  transpilePackages: ["@repo/ui", "@repo/api"],
  // Django's URLs end in a slash. Without this, Next.js would redirect /api/x/ to /api/x
  // before forwarding, and Django would refuse the POST.
  skipTrailingSlashRedirect: true,
  rewrites() {
    return Promise.resolve([
      { source: "/api/:path*/", destination: `${origin}/api/:path*/` },
      { source: "/api/:path*", destination: `${origin}/api/:path*` },
    ]);
  },
  headers() {
    return Promise.resolve([
      { source: "/:path*", headers: securityHeaders },
      // The service worker (P1): always the latest, and allowed to look after the whole app.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ]);
  },
};

// Source maps go to Sentry when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set
// (Vercel); without them the build just skips the upload.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
