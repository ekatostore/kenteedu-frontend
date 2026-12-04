// @vitest-environment node
import { describe, expect, it } from "vitest";

import { smsLength } from "./sms";

describe("smsLength", () => {
  it("fits 160 basic characters in one SMS", () => {
    expect(smsLength("a".repeat(160))).toEqual({ encoding: "GSM-7", characters: 160, parts: 1 });
    expect(smsLength("a".repeat(161))).toEqual({ encoding: "GSM-7", characters: 161, parts: 2 });
  });

  it("counts extension characters such as € as two", () => {
    expect(smsLength("€5").characters).toBe(3);
  });

  it("drops to 70 characters when a message has ₵, a curly quote or Ghanaian letters", () => {
    for (const text of ["GH₵ 450.00", "Efua’s fees", "Ɔsɛi"]) {
      expect(smsLength(text).encoding).toBe("UCS-2");
    }
    expect(smsLength("₵".repeat(71)).parts).toBe(2);
  });
});
