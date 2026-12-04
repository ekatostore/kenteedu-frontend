import { expect, test } from "@playwright/test";

import { gotoReady } from "./support/navigation";

test.describe("home page: tour, parent messages and downloads", () => {
  test("the product tour works with the keyboard", async ({ page }) => {
    await gotoReady(page, "/#tour");
    const tour = page.locator("#tour");

    await tour.getByRole("tab", { name: "Head teacher" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tour.getByRole("tab", { name: "Teacher", exact: true })).toBeFocused();
    await expect(tour.getByRole("tabpanel")).toContainText("Take the register in under a minute.");
  });

  test("choosing a message shows it on the phone", async ({ page }) => {
    await gotoReady(page, "/#parents");
    const section = page.locator("#parents");

    await section.getByRole("tab", { name: /Results ready/ }).click();
    await expect(section.getByRole("tabpanel")).toContainText("report card is ready");
  });

  test("the downloads are served", async ({ request }) => {
    const pdf = await request.get("/downloads/sample-report-card.pdf");
    expect(pdf.ok()).toBe(true);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");

    const xlsx = await request.get("/downloads/student-import-template.xlsx");
    expect(xlsx.ok()).toBe(true);
    expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
  });
});
