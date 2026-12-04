import { describe, expect, it } from "vitest";

import { contactSchema, isContactTopic } from "./schema";
import { toApiPayload } from "./submit";

const valid = {
  fullName: "Ama Owusu",
  replyTo: "024 813 5520",
  schoolName: "",
  topic: "pricing",
  message: "How does billing work for two campuses?",
} as const;

function messagesFor(input: Record<string, unknown>) {
  const result = contactSchema.safeParse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
}

describe("contactSchema", () => {
  it("accepts a phone number or an email to reply to", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
    expect(contactSchema.safeParse({ ...valid, replyTo: "ama@example.com" }).success).toBe(true);
  });

  it("explains every missing answer", () => {
    expect(
      messagesFor({ fullName: "", replyTo: "", schoolName: "", topic: "", message: "" }),
    ).toEqual({
      fullName: "Enter your name.",
      replyTo: "Enter an email address or phone number so we can reply.",
      topic: "Choose what your message is about.",
      message: "Tell us a little more — at least 10 characters.",
    });
  });

  it("recognises topics from ?topic= links", () => {
    expect(isContactTopic("pricing")).toBe(true);
    expect(isContactTopic("hacking")).toBe(false);
    expect(isContactTopic(null)).toBe(false);
  });
});

describe("toApiPayload", () => {
  it("sends phone numbers in international format and says which channel to use", () => {
    const payload = toApiPayload(contactSchema.parse(valid));
    expect(payload).toMatchObject({
      reply_channel: "phone",
      reply_to: "+233248135520",
      school_name: null,
    });
  });
});
