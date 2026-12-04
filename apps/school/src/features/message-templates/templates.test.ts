import { describe, expect, it } from "vitest";

import type { Template } from "./api";
import {
  channelsLabel,
  draftFrom,
  draftProblems,
  insertAt,
  templateChanges,
  unknownPlaceholders,
} from "./templates";

const template: Template = {
  id: "t",
  key: "student_absent",
  name: "Student absent",
  channels: ["email", "sms"],
  auto: true,
  system: true,
  sent_when: "",
  sms_text: "Dear parent, {student_first_name} was absent.",
  email_subject: "Absent",
  email_text: "Body",
  app_text: "",
  placeholders: ["student_first_name", "class"],
  sms_info: { characters: 1, limit: 160, parts: 1, encoding: "GSM-7" },
};

describe("message templates", () => {
  it("names the channels in order", () => {
    expect(channelsLabel(["app", "sms"])).toBe("SMS · App");
  });

  it("sends only what changed", () => {
    const draft = draftFrom(template);
    expect(templateChanges(template, { ...draft, channels: ["sms", "email"] })).toEqual({});
    expect(templateChanges(template, { ...draft, auto: false, sms_text: "Hi" })).toEqual({
      sms_text: "Hi",
      auto: false,
    });
  });

  it("finds placeholders the template can't fill", () => {
    expect(unknownPlaceholders("{amount} {class} {amount}", template.placeholders)).toEqual([
      "amount",
    ]);
    expect(
      draftProblems({ ...draftFrom(template), sms_text: "{amount}" }, template.placeholders)
        .sms_text,
    ).toMatch(/\{amount\} can’t be used/);
    expect(
      draftProblems({ ...draftFrom(template), channels: ["app"] }, template.placeholders).app_text,
    ).toMatch(/Write the app message/);
  });

  it("inserts at the cursor", () => {
    expect(insertAt("Hello !", "{class}", 6, 6)).toEqual({ value: "Hello {class}!", cursor: 13 });
    expect(insertAt("Hi", "{date}", null, null).value).toBe("Hi{date}");
  });
});
