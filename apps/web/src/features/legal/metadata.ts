import { buildMetadata } from "@/lib/seo";

import type { LegalDocument } from "./types";

/** Drafts are kept out of search results until counsel signs them off. */
export function legalMetadata(document: LegalDocument) {
  return buildMetadata({
    title: document.title,
    path: `/${document.slug}`,
    description: document.summary,
    noIndex: document.status === "draft",
  });
}
