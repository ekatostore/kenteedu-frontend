import type { MetadataRoute } from "next";

import { legalDocumentList } from "@/features/legal/content";

import { absoluteUrl } from "./seo";

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

interface PublicPage {
  path: `/${string}`;
  changeFrequency: ChangeFrequency;
  priority: number;
}

/** Every indexable page. Add new public pages here; noindex pages must stay out. */
export const publicPages: readonly PublicPage[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
  { path: "/request-to-join", changeFrequency: "monthly", priority: 0.9 },
  { path: "/modules", changeFrequency: "monthly", priority: 0.8 },
  { path: "/security", changeFrequency: "monthly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/sign-in", changeFrequency: "yearly", priority: 0.5 },
];

/**
 * Sitemap entries. `builtAt` stands in for "last modified" (pages are rebuilt on deploy);
 * legal documents use their own date and are listed only once they are final.
 */
export function sitemapEntries(builtAt: Date = new Date()): MetadataRoute.Sitemap {
  const pages = publicPages.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: builtAt,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  const legal = legalDocumentList.flatMap((document) =>
    document.status === "final" && document.lastUpdated
      ? [
          {
            url: absoluteUrl(`/${document.slug}`),
            lastModified: new Date(`${document.lastUpdated}T00:00:00Z`),
            changeFrequency: "yearly" as const,
            priority: 0.3,
          },
        ]
      : [],
  );

  return [...pages, ...legal];
}
