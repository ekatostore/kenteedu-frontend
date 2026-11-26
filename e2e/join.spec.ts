import { expect, test, type Page } from "@playwright/test";

import { gotoReady } from "./support/navigation";

async function fillStep1(page: Page) {
  await page.getByRole("textbox", { name: "School name" }).fill("Accra Grace Academy");
  await page.getByRole("combobox", { name: "School type" }).selectOption("basic-jhs");
  await page.getByRole("combobox", { name: "Region" }).selectOption("Greater Accra");
  await page.getByRole("textbox", { name: "City / town" }).fill("Madina");
  await page.getByRole("combobox", { name: "Number of students" }).selectOption("500-999");
}

async function fillStep2(page: Page) {
  await page.getByRole("textbox", { name: "Full name" }).fill("Kwabena Asiedu");
  await page.getByRole("combobox", { name: "Your role" }).selectOption("head");
  await page.getByRole("textbox", { name: "Phone number" }).fill("024 813 5520");
  await page.getByRole("textbox", { name: "Email" }).fill("k.asiedu@accragrace.edu.gh");
}

test.describe("request to join — desktop", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop layout");

  test("an empty submit shows a focused error summary", async ({ page }) => {
    await gotoReady(page, "/request-to-join");
    await page.getByRole("button", { name: "Send request" }).click();

    const summary = page.locator("[data-slot=error-summary]");
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link", { name: "Enter your school’s name." })).toBeVisible();
  });

  test("a complete request shows the confirmation", async ({ page }) => {
    await gotoReady(page, "/request-to-join?plan=yearly");
    await fillStep1(page);
    await fillStep2(page);
    await expect(page.getByRole("radio", { name: /Yearly plan/ })).toBeChecked();
    await page.getByRole("checkbox", { name: /may contact me about onboarding/ }).check();
    await page.getByRole("button", { name: "Send request" }).click();

    await expect(page.getByRole("heading", { name: "Thank you, Kwabena Asiedu!" })).toBeFocused();
    await expect(page.getByText(/Reference REQ-/)).toBeVisible();
  });

  test("?mock=error shows the failure state and keeps the answers", async ({ page }) => {
    await gotoReady(page, "/request-to-join?mock=error");
    await page.waitForTimeout(3_100); // past the anti-bot minimum fill time
    await fillStep1(page);
    await fillStep2(page);
    await page.getByRole("radio", { name: /Not sure yet/ }).check();
    await page.getByRole("checkbox", { name: /may contact me about onboarding/ }).check();
    await page.getByRole("button", { name: "Send request" }).click();

    await expect(page.getByRole("alert")).toContainText("We couldn’t send your request");
    await expect(page.getByRole("textbox", { name: "School name" })).toHaveValue(
      "Accra Grace Academy",
    );
  });
});

test.describe("request to join — phone", () => {
  test.skip(({ isMobile }) => !isMobile, "Phone layout");

  test("works one step at a time", async ({ page }) => {
    await gotoReady(page, "/request-to-join");

    await expect(page.getByRole("heading", { name: "About your school" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Contact person" })).toBeHidden();

    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("textbox", { name: "School name" })).toBeFocused();

    await fillStep1(page);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: "Contact person" })).toBeFocused();
    await expect(page.getByText("Step 2 of 4")).toBeVisible();

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("heading", { name: "About your school" })).toBeFocused();
  });
});
