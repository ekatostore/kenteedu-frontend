import { expect, test } from "@playwright/test";

import { expectNoAxeViolations } from "./support/axe";
import { gotoReady } from "./support/navigation";
import { publicPages } from "./support/routes";

// Scans run with reduced motion so nothing is mid-fade (axe would measure a half-transparent
// colour). playwright.config.ts leaves this file out of the reduced-motion project, which
// would only repeat the desktop scans.
test.use({ reducedMotion: "reduce" });

test.describe("every page meets WCAG 2.2 AA", () => {
  for (const { path } of publicPages) {
    test(path, async ({ page }) => {
      await gotoReady(page, path);
      await expectNoAxeViolations(page, path);
    });
  }

  test("404 page", async ({ page }) => {
    await gotoReady(page, "/this-page-does-not-exist");
    await expectNoAxeViolations(page, "404");
  });
});

test.describe("interactive states meet WCAG 2.2 AA", () => {
  test("mobile menu open", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only shows on small screens");
    await gotoReady(page, "/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Main menu" })).toBeVisible();
    await expectNoAxeViolations(page, "mobile menu");
  });

  test("FAQ answers open", async ({ page }) => {
    await gotoReady(page, "/");
    await page.getByText("Do parents need a smartphone?").click();
    await expectNoAxeViolations(page, "home — FAQ open");
  });

  test("request to join — error summary", async ({ page }) => {
    await gotoReady(page, "/request-to-join");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.locator("[data-slot=error-summary]")).toBeFocused();
    await expectNoAxeViolations(page, "request to join — errors shown");
  });

  test("contact — error summary and topic help", async ({ page }) => {
    await gotoReady(page, "/contact?topic=new-school");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("[data-slot=error-summary]")).toBeFocused();
    await expectNoAxeViolations(page, "contact — errors shown");
  });

  test("sign in — search results and not found", async ({ page }) => {
    await gotoReady(page, "/sign-in");
    const search = page.getByRole("searchbox", { name: "School address or name" });

    await search.fill("academy");
    await page.getByRole("button", { name: "Find school" }).click();
    await expect(page.getByRole("heading", { name: /schools? found/ })).toBeVisible();
    await expectNoAxeViolations(page, "sign in — results");

    await search.fill("Nowhere College");
    await page.getByRole("button", { name: "Find school" }).click();
    await expect(page.getByRole("heading", { name: /No school matches/ })).toBeVisible();
    await expectNoAxeViolations(page, "sign in — not found");
  });

  test("sign in — password errors", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=northbridge&mock=invalid");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Enter your email address or phone number.")).toBeVisible();
    await expectNoAxeViolations(page, "sign in — field errors");

    await page.getByRole("textbox", { name: "Email or phone number" }).fill("024 813 5520");
    await page.getByLabel(/^Password/).fill("wrong");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expectNoAxeViolations(page, "sign in — wrong details");
  });

  test("sign in — SMS code and password reset", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=temahills");
    await page.getByRole("button", { name: "Sign in with a code by SMS" }).click();
    await page.getByRole("textbox", { name: "Phone number" }).fill("024 813 5520");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
    await expectNoAxeViolations(page, "sign in — enter code");

    await page.getByRole("button", { name: "Use password instead" }).click();
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.getByRole("textbox", { name: "Email or phone number" }).fill("parent@example.com");
    await page.getByRole("button", { name: "Send reset instructions" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expectNoAxeViolations(page, "sign in — reset sent");
  });

  test("legal page with the table of contents open", async ({ page, isMobile }) => {
    await gotoReady(page, "/privacy");
    if (isMobile) await page.locator("summary", { hasText: "On this page" }).click();
    await expectNoAxeViolations(page, "privacy — contents open");
  });
});
