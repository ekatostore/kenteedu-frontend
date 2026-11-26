/**
 * Legal documents are plain data so a lawyer's edits are easy to apply, and so the table of
 * contents, numbering and sitemap all come from one place.
 *
 * Text in [square brackets] is a placeholder; it is highlighted on the page until replaced.
 */
export type LegalBlock =
  | string
  | { list: readonly string[] }
  /** A short "in plain words" summary shown in a tinted box. */
  | { summary: string };

export interface LegalSection {
  /** Anchor id, e.g. "your-rights" → /privacy#your-rights. Keep stable once published. */
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
}

export type LegalSlug = "terms" | "privacy" | "data-processing";

export interface LegalDocument {
  slug: LegalSlug;
  title: string;
  /** One or two sentences for the page hero and meta description. */
  summary: string;
  /**
   * "draft" pages show a banner, are kept out of search results and left out of the sitemap.
   * TODO(legal): switch to "final" and set lastUpdated once counsel has approved the text.
   */
  status: "draft" | "final";
  /** YYYY-MM-DD; required when status is "final". */
  lastUpdated: string | null;
  sections: readonly LegalSection[];
}
