import { expect, test } from "@playwright/test";

import { gotoReady } from "./support/navigation";

// Uses the stubbed API in src/features/auth/api.ts (demo schools, demo code 123456).

test.describe("school sign in", () => {
  test.beforeEach(async ({ page }) => {
    await gotoReady(page, "/sign-in");
    await page.evaluate(() => window.localStorage.clear());
  });

  test("find a school by name, then sign in with a password", async ({ page }) => {
    await page.getByRole("searchbox", { name: "School address or name" }).fill("accra grace");
    await page.getByRole("button", { name: "Find school" }).click();

    await expect(page.getByRole("heading", { name: "1 school found" })).toBeFocused();
    await page.getByRole("button", { name: /Accra Grace Academy/ }).click();

    await expect(page.getByRole("heading", { name: "Akwaaba — welcome back" })).toBeFocused();
    await expect(page).toHaveURL(/\?school=accragrace$/);

    await page.getByRole("textbox", { name: "Email or phone number" }).fill("024 813 5520");
    await page.getByLabel(/^Password/).fill("demo-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page.getByRole("heading", { name: "You’re signed in" })).toBeFocused();

    // The school is offered next time.
    await gotoReady(page, "/sign-in");
    await expect(
      page.getByRole("button", { name: "Continue to Accra Grace Academy" }),
    ).toBeVisible();
  });

  test("a ?school= link opens that school's sign in", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=northbridge");
    await expect(page.getByRole("heading", { name: "Akwaaba — welcome back" })).toBeVisible();
    await expect(page.getByText("Northbridge Academy", { exact: true })).toBeVisible();
  });

  test("an unknown address explains what to do", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=nowhere");
    await expect(page.getByText("We couldn’t find that school")).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "School address or name" })).toBeVisible();
  });

  test("wrong details show an error and clear the password", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=northbridge&mock=invalid");
    await page.getByRole("textbox", { name: "Email or phone number" }).fill("024 813 5520");
    const password = page.getByLabel(/^Password/);
    await password.fill("wrong");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page.getByRole("alert")).toContainText("incorrect");
    await expect(password).toBeFocused();
    await expect(password).toHaveValue("");
  });

  test("sign in with an SMS code", async ({ page }) => {
    await gotoReady(page, "/sign-in?school=temahills");
    await page.getByRole("button", { name: "Sign in with a code by SMS" }).click();
    await page.getByRole("textbox", { name: "Phone number" }).fill("024 813 5520");
    await page.getByRole("button", { name: "Send code" }).click();

    await expect(page.getByRole("heading", { name: "Enter your code" })).toBeFocused();
    await expect(page.getByText("024 ••• ••20")).toBeVisible();
    await page.getByRole("textbox", { name: "6-digit code" }).fill("123456");
    await page.getByRole("button", { name: "Verify and sign in" }).click();

    await expect(page.getByRole("heading", { name: "You’re signed in" })).toBeFocused();
  });

  test("the sign-in page works on a 320px screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await gotoReady(page, "/sign-in?school=kumasiroyal");
    await expect(page.getByRole("heading", { name: "Akwaaba — welcome back" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
