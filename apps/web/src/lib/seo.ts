import type { Metadata } from "next";

import { isProduction } from "@/config/env";
import { siteConfig } from "@/config/site";

export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

const defaultShareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — ${siteConfig.tagline}`,
};

export interface PageMetadataInput {
  title?: string;
  description?: string;
  path: `/${string}`;
  noIndex?: boolean;
}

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
      images: [defaultShareImage],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
    },
    ...(noIndex || !isProduction ? { robots: { index: false, follow: !noIndex } } : {}),
  };
}
