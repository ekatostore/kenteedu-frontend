import { expect, test } from "@playwright/test";

import { gotoReady } from "./support/navigation";

test.describe("school sign in", () => {
  test.beforeEach(async ({ page }) => {
    await gotoReady(page, "/sign-in");
    await page.evaluate(() => window.localStorage.clear());
  });

  test("find a school by name, then go to its own sign-in page", async ({ page }) => {
    await page.getByRole("searchbox", { name: "School address or name" }).fill("accra grace");
    await page.getByRole("button", { name: "Find school" }).click();

    await expect(page.getByRole("heading", { name: "1 school found" })).toBeFocused();
    await page.getByRole("button", { name: /Accra Grace Academy/ }).click();

    await expect(
      page.getByRole("heading", { name: "Sign in at Accra Grace Academy" }),
    ).toBeFocused();
    await expect(page).toHaveURL(/\?school=accragrace$/);

    const link = page.getByRole("link", { name: "Continue to Accra Grace Academy" });
    await expect(link).toHaveAttribute("href", /^https?:\/\/accragrace\.[^/]+\/sign-in$/);

    const href = await link.getAttribute("href");
    await page.route(href ?? "", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>School sign in</title>" }),
    );
    await link.click();
    await expect(page).toHaveURL(href ?? "");

    await gotoReady(page, "/sign-in");
    await expect(
      page.getByRole("link", { name: "Continue to Accra Grace Academy" }),
    ).toHaveAttribute("href", href ?? "");
  });

  test("a ?school= link opens that school", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=northbridge");
    await expect(
      page.getByRole("heading", { name: "Sign in at Northbridge Academy" }),
    ).toBeVisible();
    await expect(page.getByText("Northbridge Academy", { exact: true })).toBeVisible();
  });

  test("an unknown address explains what to do", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=nowhere");
    await expect(page.getByText("We couldn’t find that school")).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "School address or name" })).toBeVisible();
  });

  test("the sign-in page works on a 320px screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await gotoReady(page, "/sign-in?school=kumasiroyal");
    await expect(
      page.getByRole("heading", { name: "Sign in at Kumasi Royal College" }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
