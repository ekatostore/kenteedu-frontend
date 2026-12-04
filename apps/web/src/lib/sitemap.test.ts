import { describe, expect, it } from "vitest";

import robots from "@/app/robots";
import { legalDocumentList } from "@/features/legal/content";

import { publicPages, sitemapEntries } from "./sitemap";

describe("sitemap", () => {
  const entries = sitemapEntries(new Date("2026-11-25T00:00:00Z"));
  const urls = entries.map((entry) => entry.url);

  it("lists every public page once, as an absolute URL", () => {
    expect(new Set(urls).size).toBe(urls.length);
    for (const page of publicPages) {
      expect(urls).toContain(new URL(page.path, "http://localhost:3000").toString());
    }
    for (const url of urls) expect(url).toMatch(/^https?:\/\//);
  });

  it("leaves out legal documents that are still drafts", () => {
    for (const document of legalDocumentList.filter((item) => item.status === "draft")) {
      expect(urls.some((url) => url.endsWith(`/${document.slug}`))).toBe(false);
    }
  });

  it("never lists development pages", () => {
    expect(urls.some((url) => url.includes("/specimen"))).toBe(false);
  });
});

describe("robots", () => {
  it("blocks all crawling outside production", () => {
    // The test environment is not production.
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});
