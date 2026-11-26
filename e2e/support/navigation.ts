import type { Page } from "@playwright/test";

/**
 * Go to a page and wait until React has hydrated it (the app sets <html data-hydrated>
 * outside production). Use before typing or clicking: an early click on a form would let
 * the browser submit it natively and reload the page.
 */
export async function gotoReady(page: Page, path: string) {
  const response = await page.goto(path);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  return response;
}
