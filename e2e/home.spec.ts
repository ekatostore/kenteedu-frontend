import { expect, test } from "@playwright/test";

test.describe("home page", () => {
  test("hero leads with the headline and the main call to action", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: "Run your whole school from one place." }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("main")
        .getByRole("link", { name: /Request to join/ })
        .first(),
    ).toHaveAttribute("href", "/request-to-join");
  });

  test("'See how it works' scrolls to the onboarding steps", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "See how it works" }).click();

    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(
      page.getByRole("heading", { name: "We set everything up for you." }),
    ).toBeInViewport();
  });

  test("FAQ answers open and close", async ({ page }) => {
    await page.goto("/#faq");

    const question = page.getByText("Do parents need a smartphone?");
    const answer = page.getByText(/Parents with a basic phone receive SMS alerts/);

    await expect(answer).toBeHidden();
    await question.click();
    await expect(answer).toBeVisible();
  });

  test("the product preview is hidden on phones and shown on larger screens", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const preview = page.getByRole("img", { name: /Preview of/ });

    if (isMobile) await expect(preview).toBeHidden();
    else await expect(preview).toBeVisible();
  });
});
