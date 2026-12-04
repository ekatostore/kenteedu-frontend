import { describe, expect, it } from "vitest";

import {
  channelLine,
  checkAttachment,
  composeBody,
  composeValuesFrom,
  estimateBody,
  guardiansLabel,
  readLine,
  validateCompose,
} from "./announcements";

const options = {
  audiences: [
    { key: "everyone", label: "Everyone" },
    { key: "classes", label: "Specific classes" },
  ],
};
const now = new Date("2026-11-29T10:00:00Z");

describe("announcements", () => {
  it("starts a new announcement for everyone, in the app", () => {
    const values = composeValuesFrom(null, options);
    expect(values.audience).toBe("everyone");
    expect(values.channels).toEqual(["app"]);
    expect(composeValuesFrom(null, { audiences: [{ key: "classes", label: "" }] }).audience).toBe(
      "classes",
    );
  });

  it("checks before sending", () => {
    const values = { ...composeValuesFrom(null, options), title: "Revision", body: "Saturday" };
    expect(validateCompose(values, true, now)).toEqual({});
    expect(validateCompose({ ...values, title: "" }, false, now)).toEqual({
      title: "Give the announcement a title.",
    });
    expect(validateCompose({ ...values, audience: "classes", channels: [] }, true, now)).toEqual({
      classes: "Choose at least one class.",
      channels: "Choose at least one channel.",
    });
    expect(
      validateCompose(
        { ...values, delivery: "schedule", date: "2026-11-28", time: "09:00" },
        true,
        now,
      ).time,
    ).toBe("Choose a time in the future.");
  });

  it("sends classes only for a class audience", () => {
    const values = {
      ...composeValuesFrom(null, options),
      title: " T ",
      body: "B",
      classes: ["c1"],
    };
    const body = composeBody(values, "draft");
    expect(body.classes).toEqual([]);
    expect(body.title).toBe("T");
    expect(body.scheduled_for).toBe(null);
    expect(composeBody({ ...values, audience: "classes" }, "now").classes).toEqual(["c1"]);
  });

  it("starts from the Students list for chosen students' guardians", () => {
    const withSms = {
      ...options,
      channels: [
        { key: "app", label: "In-app" },
        { key: "sms", label: "SMS" },
      ],
    };
    const values = composeValuesFrom(null, withSms, ["s1", "s2"]);
    expect(values.audience).toBe("guardians");
    expect(values.channels).toEqual(["app", "sms"]);
    expect(composeBody({ ...values, title: "T", body: "B" }, "now").students).toEqual(["s1", "s2"]);
    expect(estimateBody(values).students).toEqual(["s1", "s2"]);
    expect(estimateBody({ ...values, audience: "everyone" }).students).toBe(undefined);
    expect(
      validateCompose({ ...values, title: "T", body: "B", students: [] }, true, now).classes,
    ).toBe("Choose the students on the Students list first.");
    expect(guardiansLabel(1)).toBe("Guardians of 1 chosen student");
  });

  it("describes reach and cost", () => {
    const estimate = {
      people: 80,
      app: 80,
      sms: 80,
      sms_parts: 2,
      credits: 160,
      email: 62,
      sms_info: { characters: 1, limit: 160, parts: 1, encoding: "GSM-7" },
    };
    expect(channelLine("sms", estimate)).toBe("80 messages · about 160 credits");
    expect(channelLine("email", estimate)).toBe("62 recipients with email");
    expect(readLine({ read: 1146, of: 1320 })).toBe("Read by 1,146 of 1,320");
    expect(readLine(undefined)).toBe("");
  });

  it("checks attachments", () => {
    expect(checkAttachment({ type: "text/plain", size: 1 } as File)).toBe(
      "Choose a PDF, PNG or JPEG file.",
    );
    expect(checkAttachment({ type: "application/pdf", size: 11 * 1024 * 1024 } as File)).toBe(
      "Files can be up to 10 MB.",
    );
  });
});
