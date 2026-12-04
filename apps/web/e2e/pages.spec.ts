import { expect, test } from "@playwright/test";

import { publicPages } from "./support/routes";

for (const { path, heading } of publicPages) {
  test(`${path} renders with its heading`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });
}

test("module cards can be linked to directly", async ({ page }) => {
  await page.goto("/modules#fees");
  await expect(page.getByRole("heading", { name: "Fees & payments" })).toBeInViewport();
});

test("the pricing estimator updates as you type", async ({ page }) => {
  await page.goto("/pricing#estimate");

  const input = page.getByRole("textbox", { name: "Number of students" });
  await input.fill("650");

  await expect(page.getByText("GH₵ 42,250")).toBeVisible();
  await expect(page.getByText("GH₵ 6,500")).toBeVisible();
});

test("legal pages link each section from the table of contents", async ({ page, isMobile }) => {
  await page.goto("/privacy");
  if (isMobile) await page.locator("summary", { hasText: "On this page" }).click();
  await page
    .getByRole("link", { name: /Your rights/ })
    .first()
    .click();
  await expect(page).toHaveURL(/#your-rights$/);
  await expect(page.getByRole("heading", { name: /Your rights/, level: 2 })).toBeInViewport();
});
