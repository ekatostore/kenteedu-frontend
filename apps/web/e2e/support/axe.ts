import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** WCAG 2.2 level AA, which includes the 2.0 and 2.1 A/AA rules. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Run axe on the page as it is now and fail with a readable list of problems.
 * `label` names the state being checked (e.g. "contact — errors shown").
 */
export async function expectNoAxeViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  const report = violations.map((violation) => {
    const targets = violation.nodes
      .slice(0, 5)
      .map((node) => node.target.join(" "))
      .join(" | ");
    return `${violation.id} [${violation.impact ?? "unknown"}] ${violation.help} → ${targets}`;
  });

  expect(report, `Accessibility problems on ${label}`).toEqual([]);
}
