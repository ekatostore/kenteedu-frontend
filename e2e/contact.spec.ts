import { expect, test } from "@playwright/test";

import { gotoReady } from "./support/navigation";

test.describe("contact", () => {
  test("an empty message shows a focused error summary", async ({ page }) => {
    await gotoReady(page, "/contact");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("[data-slot=error-summary]")).toBeFocused();
  });

  test("a complete message is confirmed", async ({ page }) => {
    await gotoReady(page, "/contact?topic=pricing");
    await expect(page.getByRole("combobox", { name: "What is it about?" })).toHaveValue("pricing");
    await page.getByRole("textbox", { name: "Your name" }).fill("Ama Owusu");
    await page.getByRole("textbox", { name: "Phone number or email" }).fill("024 813 5520");
    await page
      .getByRole("textbox", { name: "Message" })
      .fill("How does billing work for two campuses?");
    // The form ignores anything sent faster than a person could type it.
    await page.waitForTimeout(3_100);
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByRole("heading", { name: /Thanks, Ama/ })).toBeFocused();
    await expect(page.getByText(/^MSG-/)).toBeVisible();
  });

  test("placeholder contact details are not turned into links", async ({ page }) => {
    await gotoReady(page, "/contact");
    await expect(page.getByRole("link", { name: "[Phone number]" })).toHaveCount(0);
  });
});
