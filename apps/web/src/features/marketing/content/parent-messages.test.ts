// @vitest-environment node
import { describe, expect, it } from "vitest";

import { smsLength } from "@/lib/sms";

import { parentMessages, SMS_SENDER } from "./parent-messages";

describe("sample parent messages", () => {
  it.each(parentMessages.map((message) => [message.label, message.text] as const))(
    "%s fits in a single basic SMS",
    (_label, text) => {
      // A ₵ or a curly ’ here would quietly halve the limit to 70 characters.
      expect(smsLength(text)).toMatchObject({ encoding: "GSM-7", parts: 1 });
    },
  );

  it("uses a valid alphanumeric sender ID (at most 11 characters)", () => {
    expect(SMS_SENDER).toMatch(/^[A-Za-z0-9 ]{1,11}$/);
  });
});
