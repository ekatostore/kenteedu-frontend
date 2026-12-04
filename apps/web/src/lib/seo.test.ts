import { describe, expect, it } from "vitest";

import { absoluteUrl, buildMetadata } from "./seo";

describe("buildMetadata", () => {
  it("sets the canonical URL, social tags and the default share image", () => {
    const metadata = buildMetadata({
      title: "Pricing",
      path: "/pricing",
      description: "Simple pricing per student.",
    });

    expect(metadata.title).toBe("Pricing");
    expect(metadata.alternates?.canonical).toBe("/pricing");
    expect(metadata.openGraph).toMatchObject({
      url: "/pricing",
      locale: "en_GH",
      description: "Simple pricing per student.",
      images: [expect.objectContaining({ url: "/opengraph-image", width: 1200, height: 630 })],
    });
  });

  it("lets the home page use the root title", () => {
    expect(buildMetadata({ path: "/" })).not.toHaveProperty("title");
  });

  it("keeps noindex pages out of search results and stops link following", () => {
    expect(buildMetadata({ path: "/terms", noIndex: true }).robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it("never lets a non-production build be indexed", () => {
    // Tests run outside production, so even indexable pages are marked noindex.
    expect(buildMetadata({ path: "/pricing" }).robots).toEqual({ index: false, follow: true });
  });
});

describe("absoluteUrl", () => {
  it("resolves paths against the site URL", () => {
    expect(absoluteUrl("/sitemap.xml")).toBe("http://localhost:3000/sitemap.xml");
  });
});
