import { describe, expect, it } from "vitest";

import type { Report } from "./api";
import {
  describeSchedule,
  downloadQuery,
  downloadValuesFrom,
  emailsIn,
  filterCatalogue,
  scheduleBody,
  scheduleValuesFrom,
  validateSchedule,
} from "./reports";

const report = (key: string, extra: Partial<Report> = {}): Report => ({
  key,
  title: key,
  description: "",
  formats: ["csv"],
  params: ["term"],
  needs_class: false,
  ...extra,
});

describe("reports", () => {
  it("searches the catalogue", () => {
    const sections = [
      {
        key: "students",
        label: "Students",
        module: null,
        reports: [
          report("enrolment", { title: "Enrolment summary" }),
          report("class_lists", { title: "Class lists" }),
        ],
      },
      {
        key: "finance",
        label: "Finance",
        module: "fees",
        reports: [report("cash_book", { title: "Cash book" })],
      },
    ];
    expect(
      filterCatalogue(sections, "class").map((section) => section.reports.map((item) => item.key)),
    ).toEqual([["class_lists"]]);
    expect(filterCatalogue(sections, " ")).toHaveLength(2);
  });

  it("asks only for what a report takes", () => {
    const broadsheet = report("broadsheet", {
      params: ["term", "class"],
      needs_class: true,
      formats: ["pdf", "csv"],
    });
    const values = { ...downloadValuesFrom(broadsheet, "t1"), class: "c1" };
    expect(values.output).toBe("pdf");
    expect(downloadQuery(broadsheet, values)).toEqual({
      term: "t1",
      class: "c1",
      period: undefined,
      output: "pdf",
    });
    expect(downloadQuery(report("defaulters"), { ...values, output: "csv" })).toEqual({
      term: "t1",
      class: undefined,
      period: undefined,
      output: "csv",
    });
  });

  it("checks and sends a schedule", () => {
    const values = { ...scheduleValuesFrom(null, "ama@school.edu.gh"), report: "fee_collection" };
    expect(validateSchedule(values, report("fee_collection"))).toEqual({});
    expect(
      validateSchedule({ ...values, recipients: "ama@school, x" }, report("fee_collection"))
        .recipients,
    ).toBe("“ama@school” isn’t an email address.");
    expect(validateSchedule(values, report("class_lists", { formats: ["pdf"] })).report).toMatch(
      /can’t be emailed/,
    );
    expect(emailsIn("a@b.gh; c@d.gh\ne@f.gh")).toEqual(["a@b.gh", "c@d.gh", "e@f.gh"]);
    expect(
      scheduleBody(
        { ...values, frequency: "monthly", day_of_month: "15" },
        report("fee_collection"),
      ),
    ).toEqual({
      report: "fee_collection",
      params: {},
      frequency: "monthly",
      day_of_month: 15,
      recipients: ["ama@school.edu.gh"],
      active: true,
    });
    expect(describeSchedule({ frequency: "weekly", weekday: 0, day_of_month: 1 })).toBe(
      "Weekly on Monday",
    );
    expect(describeSchedule({ frequency: "monthly", weekday: 0, day_of_month: 22 })).toBe(
      "Monthly on the 22nd",
    );
  });
});
