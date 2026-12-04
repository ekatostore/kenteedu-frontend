import { describe, expect, it } from "vitest";

import type { ClassCards, Remarks } from "./api";
import {
  cardHref,
  gradingLine,
  neighbours,
  notApprovedLine,
  remarkChanges,
  remarksLine,
} from "./report-cards";

const saved: Remarks = {
  conduct: "Respectful",
  interests: "",
  class_teacher_remark: "Good term",
  head_remark: "",
  promoted_to: "",
};

const row = (id: string) => ({
  student: { id, full_name: id, admission_number: "" },
  status: "draft",
  remark_done: false,
  average: null,
  position: null,
});

describe("report cards", () => {
  it("sends only the remarks that changed", () => {
    expect(remarkChanges(saved, { conduct: " Respectful ", interests: "Choir " }, false)).toEqual({
      interests: "Choir",
    });
    expect(remarkChanges(saved, { head_remark: "Well done" }, false)).toEqual({});
    expect(remarkChanges(saved, { head_remark: "Well done" }, true)).toEqual({
      head_remark: "Well done",
    });
  });

  it("finds the students before and after", () => {
    const rows: ClassCards["results"] = [row("a"), row("b"), row("c")];
    expect(neighbours(rows, "b")).toEqual({ index: 1, previous: "a", next: "c" });
    expect(neighbours(rows, "a").previous).toBe(undefined);
    expect(neighbours(rows, "c").next).toBe(undefined);
  });

  it("writes the lines on the page", () => {
    expect(gradingLine([{ grade: "1", low: 80, high: 100, interpretation: "Highest" }])).toBe(
      "1 (80–100) Highest",
    );
    expect(remarksLine({ remarks_done: 34, students: 38 })).toBe("34 of 38 remarks complete");
    expect(notApprovedLine(["A", "B", "C", "D", "E", "F"])).toBe("A, B, C, D and 2 more");
    expect(cardHref("s1", "t1")).toBe("/report-cards/s1?term=t1");
  });
});
