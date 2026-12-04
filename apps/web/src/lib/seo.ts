import type { Metadata } from "next";

import { isProduction } from "@/config/env";
import { siteConfig } from "@/config/site";

/** "/pricing" → "https://example.com/pricing" (from NEXT_PUBLIC_SITE_URL). */
export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

/** The default share card (src/app/opengraph-image.tsx). Pages with their own card override it. */
const defaultShareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — ${siteConfig.tagline}`,
};

export interface PageMetadataInput {
  /** Page title without the site name; the root layout's template appends it. Omit for home. */
  title?: string;
  /** 120–160 characters works best in search results. */
  description?: string;
  /** Path of the page, e.g. "/pricing". Used for the canonical URL and og:url. */
  path: `/${string}`;
  /** Keep the page out of search results (e.g. the "request received" state, legal drafts). */
  noIndex?: boolean;
}

/**
 * Builds consistent metadata for a page: title, description, canonical URL, Open Graph and
 * Twitter tags. URLs are resolved against `metadataBase` (NEXT_PUBLIC_SITE_URL).
 * Open Graph images come from the `opengraph-image` file convention, which Next.js merges in.
 */
export function buildMetadata({
  title,
  description = siteConfig.description,
  path,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const socialTitle = title
    ? `${title} · ${siteConfig.name}`
    : `${siteConfig.name} — ${siteConfig.tagline}`;

  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      title: socialTitle,
      description,
      // Set explicitly: a page's openGraph object replaces its parent's, images included.
      images: [defaultShareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      // No twitter:image: X falls back to og:image, so page-specific cards work there too.
    },
    ...(noIndex || !isProduction ? { robots: { index: false, follow: !noIndex } } : {}),
  };
}
