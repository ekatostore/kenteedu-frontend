import { expect, test } from "@playwright/test";

test.describe("motion", () => {
  test("nothing is hidden on first paint, and content further down appears on scroll", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const faq = page.locator("#faq");
    await faq.scrollIntoViewIfNeeded();
    const firstQuestion = faq.locator("details").first();
    await expect(firstQuestion).toBeVisible();
    await expect(firstQuestion).toHaveCSS("opacity", "1");
  });

  test("moving between pages keeps the new page readable", async ({ page, isMobile }) => {
    test.skip(isMobile, "Uses the desktop header links");
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simple pricing per student.");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("content is never hidden for reveals", async ({ page }) => {
      await page.goto("/");
      await page.locator("#faq").scrollIntoViewIfNeeded();
      await expect(page.locator("[data-reveal='hidden']")).toHaveCount(0);
    });

    test("the Kente stripes stay still", async ({ page }) => {
      await page.goto("/");
      const animationName = await page
        .locator("[data-kente-weave]")
        .first()
        .evaluate((element) => getComputedStyle(element).animationName);
      expect(animationName).toBe("none");
    });
  });
});
