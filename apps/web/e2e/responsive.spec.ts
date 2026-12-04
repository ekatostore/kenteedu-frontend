import { expect, test, type Page } from "@playwright/test";

import { gotoReady } from "./support/navigation";
import { publicPages } from "./support/routes";

// Runs in the desktop project only (see playwright.config.ts): each test sets its own size.

async function horizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe("320px wide (WCAG reflow)", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  for (const { path, heading } of publicPages) {
    test(`${path} fits without scrolling sideways`, async ({ page }) => {
      await gotoReady(page, path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test("the menu button replaces the header links", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Pricing", exact: true }),
    ).toBeHidden();
  });

  test("the join form shows one step at a time", async ({ page }) => {
    await gotoReady(page, "/request-to-join");
    await expect(page.getByRole("textbox", { name: "School name" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Full name" })).toBeHidden();
  });
});

test.describe("200% text zoom", () => {
  // 640px at 200% zoom lays out like 320px: content must still fit and stay readable.
  test.use({ viewport: { width: 640, height: 900 } });

  for (const path of ["/", "/pricing", "/request-to-join", "/sign-in"]) {
    test(`${path} reflows when text is enlarged`, async ({ page }) => {
      await gotoReady(page, path);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("touch targets", () => {
  test.use({ viewport: { width: 375, height: 800 }, hasTouch: true });

  for (const path of ["/", "/contact", "/sign-in?school=northbridge"]) {
    test(`${path}: buttons and form controls are at least 44px tall`, async ({ page }) => {
      await gotoReady(page, path);
      const tooSmall = await page.evaluate(() => {
        const selector =
          'main button, main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), main select, main [data-slot="button"]';
        return Array.from(document.querySelectorAll<HTMLElement>(selector))
          .filter((element) => {
            const box = element.getBoundingClientRect();
            const hidden = box.width === 0 || element.closest("[aria-hidden='true']");
            return !hidden && box.height < 44;
          })
          .map((element) => element.outerHTML.slice(0, 120));
      });
      expect(tooSmall).toEqual([]);
    });
  }
});
