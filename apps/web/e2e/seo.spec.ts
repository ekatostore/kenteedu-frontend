import { expect, test } from "@playwright/test";

// e2e runs a non-production build, so robots and meta tags are in their "never index" state.

test("robots.txt blocks crawling outside production", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain("Disallow: /");
});

test("the sitemap lists public pages and leaves out draft legal pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  expect(xml).toContain("/pricing</loc>");
  expect(xml).toContain("/request-to-join</loc>");
  expect(xml).not.toContain("/privacy</loc>");
});

test("the web app manifest and its icons are served", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const { icons } = (await manifest.json()) as { icons: { src: string }[] };
  for (const icon of icons) {
    const image = await request.get(icon.src);
    expect(image.ok(), icon.src).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/png");
  }
});

test("share images are generated", async ({ request }) => {
  for (const path of ["/opengraph-image", "/pricing/opengraph-image"]) {
    const image = await request.get(path);
    expect(image.ok(), path).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/png");
  }
});

test("pages carry social tags and structured data", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
    "content",
    /opengraph-image/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/pricing$/);

  const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(jsonLd ?? "{}")).toMatchObject({ "@context": "https://schema.org" });
});

test("draft legal pages are not indexable", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByText("Draft for legal review")).toBeVisible();
});
