import { expect, test, type Locator, type Page } from "@playwright/test";

import { gotoReady } from "./support/navigation";

/** Press Tab until `target` has focus (fails after `limit` presses). */
async function tabTo(page: Page, target: Locator, limit = 40) {
  for (let presses = 0; presses < limit; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

async function outlineOf(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
}

test.describe("keyboard only", () => {
  test("every header link can be reached and shows a visible focus ring", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "On phones the links are inside the menu (tested below)");
    await gotoReady(page, "/");
    const header = page.getByRole("banner");

    for (const name of ["Pricing", "Modules", "School sign in", "Request to join"]) {
      const link = header.getByRole("link", { name, exact: true });
      await tabTo(page, link);
      const outline = await outlineOf(link);
      expect(outline.style, `${name} focus ring`).not.toBe("none");
      expect(outline.width, `${name} focus ring width`).toBeGreaterThanOrEqual(2);
    }
  });

  test("the phone menu opens, keeps focus inside, and closes back to its button", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "The menu button only shows on small screens");
    await gotoReady(page, "/");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    await tabTo(page, menuButton);
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Main menu" });
    await expect(dialog).toBeVisible();
    for (let presses = 0; presses < 15; presses += 1) {
      await page.keyboard.press("Tab");
      expect(
        await dialog.evaluate((element) => element.contains(document.activeElement)),
        "focus stays in the menu",
      ).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  test("FAQ answers open and close with Enter and Space", async ({ page }) => {
    await gotoReady(page, "/#faq");
    const question = page.locator("summary", { hasText: "Do parents need a smartphone?" });
    const answer = page.getByText(/Parents with a basic phone receive SMS alerts/);

    await question.focus();
    await page.keyboard.press("Enter");
    await expect(answer).toBeVisible();
    await page.keyboard.press("Space");
    await expect(answer).toBeHidden();
  });

  test("the pricing slider moves with the arrow keys", async ({ page }) => {
    await gotoReady(page, "/pricing#estimate");
    const students = page.getByRole("textbox", { name: "Number of students" });
    const slider = page.getByRole("slider", { name: "Or drag to adjust" });

    const before = Number(await slider.inputValue());
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(students).toHaveValue(String(before + 10));
  });

  test("sign in from search to signed in without a mouse", async ({ page }) => {
    await gotoReady(page, "/sign-in");

    const search = page.getByRole("searchbox", { name: "School address or name" });
    await tabTo(page, search);
    await page.keyboard.type("accra grace");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "1 school found" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /Accra Grace Academy/ })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "Akwaaba — welcome back" })).toBeFocused();
    await tabTo(page, page.getByRole("textbox", { name: "Email or phone number" }));
    await page.keyboard.type("024 813 5520");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel(/^Password/)).toBeFocused();
    await page.keyboard.type("demo-password");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "You’re signed in" })).toBeFocused();
  });

  test("the contact error summary links to each field", async ({ page }) => {
    await gotoReady(page, "/contact");
    await tabTo(page, page.getByRole("button", { name: "Send message" }), 80);
    await page.keyboard.press("Enter");

    const summary = page.locator("[data-slot=error-summary]");
    await expect(summary).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(summary.getByRole("link", { name: "Enter your name." })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Your name" })).toBeFocused();
  });

  test("the request to join form follows the visual order", async ({ page }) => {
    await gotoReady(page, "/request-to-join");
    const order = [
      page.getByRole("textbox", { name: "School name" }),
      page.getByRole("combobox", { name: "School type" }),
      page.getByRole("combobox", { name: "Region" }),
      page.getByRole("textbox", { name: "City / town" }),
      page.getByRole("combobox", { name: "Number of students" }),
    ];

    const [first, ...rest] = order;
    if (!first) throw new Error("No fields listed");
    await tabTo(page, first);
    for (const field of rest) {
      await page.keyboard.press("Tab");
      await expect(field).toBeFocused();
    }
  });
});
