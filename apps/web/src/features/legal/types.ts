export type LegalBlock = string | { list: readonly string[] } | { summary: string };

export interface LegalSection {
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
}

export type LegalSlug = "terms" | "privacy" | "data-processing";

export interface LegalDocument {
  slug: LegalSlug;
  title: string;
  summary: string;
  status: "draft" | "final";
  lastUpdated: string | null;
  sections: readonly LegalSection[];
}
