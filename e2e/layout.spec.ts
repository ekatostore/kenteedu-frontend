import { expect, test } from "@playwright/test";

import { gotoReady } from "./support/navigation";

test.describe("layout shell", () => {
  test("skip link is the first stop and moves focus to the main content", async ({ page }) => {
    await gotoReady(page, "/");
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("unknown URLs show the branded 404 with a way home", async ({ page }) => {
    const response = await gotoReady(page, "/this-page-does-not-exist");

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("We couldn’t find that page");
    await expect(page.getByRole("link", { name: "Go to the home page" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

test.describe("mobile menu", () => {
  test.skip(({ isMobile }) => !isMobile, "Mobile only");

  test("opens, traps focus and closes with Escape", async ({ page }) => {
    await gotoReady(page, "/");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    await menuButton.click();

    const dialog = page.getByRole("dialog", { name: "Main menu" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Request to join" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menuButton).toBeFocused();
  });
});

test.describe("sticky header", () => {
  test("returning to the top from a section leaves no gap under the header", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Uses the desktop header links");
    await gotoReady(page, "/");
    const header = page.getByRole("banner");

    await header.getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/#faq$/);
    await header.getByRole("link", { name: /home$/ }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    // The hero starts right where the header ends…
    const headerBox = await header.boundingBox();
    const heroBox = await page.locator("section[aria-labelledby='hero-title']").boundingBox();
    expect(heroBox?.y).toBeCloseTo((headerBox?.y ?? 0) + (headerBox?.height ?? 0), 0);

    // …and nothing hangs below the header (an overhanging layer caused the original gap).
    const overhang = await header.evaluate((element) => {
      const after = getComputedStyle(element, "::after");
      return after.content === "none" ? 0 : parseFloat(after.height) || 0;
    });
    expect(overhang).toBe(0);
  });
});
