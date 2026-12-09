import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import "./src/config/env";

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
const liveOrigin = origin.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV === "development";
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

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelToolbar}`,
  `style-src 'self' 'unsafe-inline'${vercelToolbar}`,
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
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_APP_BUILD:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36),
  },
  poweredByHeader: false,
  transpilePackages: ["@repo/ui", "@repo/api"],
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

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
