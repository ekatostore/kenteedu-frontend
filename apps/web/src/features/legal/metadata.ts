import { buildMetadata } from "@/lib/seo";

import type { LegalDocument } from "./types";

export function legalMetadata(document: LegalDocument) {
  return buildMetadata({
    title: document.title,
    path: `/${document.slug}`,
    description: document.summary,
    noIndex: document.status === "draft",
  });
}
