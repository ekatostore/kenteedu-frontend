import type { NextConfig } from "next";

// Importing the env module validates every public variable at build time.
import { env } from "./src/config/env";

const isDev = process.env.NODE_ENV === "development";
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
  `connect-src 'self' ${apiOrigin}${isDev ? " ws:" : ""}${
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
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  headers() {
    return Promise.resolve([{ source: "/:path*", headers: securityHeaders }]);
  },
};

export default nextConfig;
