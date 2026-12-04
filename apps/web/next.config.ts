import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

// Importing the env module validates every public variable at build time.
import { env } from "./src/config/env";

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
const apiOrigin = new URL(env.NEXT_PUBLIC_API_URL).origin;

/**
 * Content Security Policy.
 * A nonce-based policy would force every page to render dynamically, so we use a
 * static policy that keeps pages statically generated. 'unsafe-inline' scripts are
 * needed for Next.js's inline bootstrap scripts in that mode.
 * The Vercel toolbar sources are only allowed on preview deployments.
 */
const vercelToolbar = isVercelPreview ? " https://vercel.live" : "";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelToolbar}`,
  `style-src 'self' 'unsafe-inline'${vercelToolbar}`,
  `img-src 'self' data: blob:${isVercelPreview ? " https://vercel.live https://vercel.com" : ""}`,
  `font-src 'self'${isVercelPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self' ${apiOrigin}${sentryOrigin}${isDev ? " ws:" : ""}${
    isVercelPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""
  }`,
  `frame-src ${isVercelPreview ? "https://vercel.live" : "'none'"}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// Vercel already sends Strict-Transport-Security on its domains and custom domains.
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The shared packages ship TypeScript source; Next.js compiles them with the app.
  transpilePackages: ["@repo/ui", "@repo/api"],
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  headers() {
    return Promise.resolve([{ source: "/:path*", headers: securityHeaders }]);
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
