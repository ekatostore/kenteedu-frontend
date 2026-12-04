import { describe, expect, it } from "vitest";

import type { PlanRow, PromotionPreview } from "./api";
import {
  planProblems,
  planSummary,
  promoteLabel,
  promotionFiltersFrom,
  promotionInput,
  promotionSearch,
  previewQuery,
} from "./promotion-plan";

const row = (id: string, target: string | null, counts: Partial<PlanRow> = {}): PlanRow => ({
  class: { id, name: id.toUpperCase() },
  students: 10,
  promote_to: target,
  promoted: target === "graduate" ? 0 : 9,
  repeating: 1,
  graduating: target === "graduate" ? 9 : 0,
  leaving: 0,
  ...counts,
});

const rows = [row("p6a", "jhs1a"), row("jhs3a", "graduate"), row("x", null)];
const none = { targets: {}, excluded: [] };

describe("promotion", () => {
  it("keeps the year, rule and pass mark in the address", () => {
    const filters = promotionFiltersFrom(new URLSearchParams("from=y1&rule=by_results&pass=45"));
    expect(filters).toEqual({ from: "y1", to: "", rule: "by_results", pass: "45" });
    expect(promotionSearch(filters)).toBe("?from=y1&rule=by_results&pass=45");
    expect(previewQuery(filters).pass_mark).toBe("45");
    expect(previewQuery({ ...filters, pass: "120" }).pass_mark).toBe(undefined);
    expect(promotionSearch({ ...filters, rule: "all_unless_marked" })).toBe("?from=y1");
  });

  it("adds up the plan on screen", () => {
    const excludeX = { targets: {}, excluded: ["x"] };
    expect(planSummary(rows, excludeX)).toEqual({
      promoted: 9,
      repeating: 2,
      graduating: 9,
      leaving: 0,
      total: 20,
    });
    // Graduating P6 instead moves its count.
    expect(planSummary(rows, { targets: { p6a: "graduate" }, excluded: ["x"] }).graduating).toBe(
      18,
    );
    expect(promoteLabel(planSummary(rows, excludeX))).toBe("Promote 18 students");
  });

  it("asks for a destination for every class", () => {
    expect(planProblems(rows, none)).toEqual(["Choose where X moves to."]);
    expect(planProblems(rows, { targets: { x: "x" }, excluded: [] })).toEqual([
      "X can’t move into itself.",
    ]);
    expect(planProblems(rows, { targets: {}, excluded: ["p6a", "jhs3a", "x"] })).toEqual([
      "Choose at least one class.",
    ]);
  });

  it("sends every included class with its destination", () => {
    const preview = {
      from_year: { id: "y1", name: "2026/2027" },
      to_year: { id: "y2", name: "2027/2028" },
      classes: rows,
    } as PromotionPreview;
    const body = promotionInput(
      preview,
      { targets: { x: "jhs1a" }, excluded: ["jhs3a"] },
      { rule: "all_unless_marked", pass: "", keepClassTeachers: false, notifyGuardians: true },
    );
    expect(body.targets).toEqual({ p6a: "jhs1a", x: "jhs1a" });
    expect(body.include).toEqual(["p6a", "x"]);
    expect("pass_mark" in body).toBe(false);
  });
});
