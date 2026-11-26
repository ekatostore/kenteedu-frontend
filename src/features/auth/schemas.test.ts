import { describe, expect, it } from "vitest";

import {
  codeVerifySchema,
  findSchoolSchema,
  forgotPasswordSchema,
  passwordSignInSchema,
} from "./schemas";

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? undefined : result.error?.issues[0]?.message;
}

describe("passwordSignInSchema", () => {
  const valid = { identifier: "k.asiedu@accragrace.edu.gh", password: "secret", remember: false };

  it("accepts an email or a Ghana phone number", () => {
    expect(passwordSignInSchema.safeParse(valid).success).toBe(true);
    expect(passwordSignInSchema.safeParse({ ...valid, identifier: "024 813 5520" }).success).toBe(
      true,
    );
    expect(
      passwordSignInSchema.safeParse({ ...valid, identifier: "+233 24 813 5520" }).success,
    ).toBe(true);
  });

  it.each([
    ["", "Enter your email address or phone number."],
    ["k.asiedu@", "Enter an email address in the correct format, like name@example.com."],
    ["12345", "Enter an email address, or a Ghana phone number like 024 123 4567."],
  ])("rejects identifier %j with one clear message", (identifier, message) => {
    const result = passwordSignInSchema.safeParse({ ...valid, identifier });
    expect(firstMessage(result)).toBe(message);
    expect(result.error?.issues.filter((issue) => issue.path[0] === "identifier")).toHaveLength(1);
  });

  it("keeps spaces in passwords but requires one", () => {
    expect(passwordSignInSchema.parse({ ...valid, password: " pass " }).password).toBe(" pass ");
    expect(firstMessage(passwordSignInSchema.safeParse({ ...valid, password: "" }))).toBe(
      "Enter your password.",
    );
  });
});

describe("other sign-in schemas", () => {
  it("requires at least two characters to find a school", () => {
    expect(firstMessage(findSchoolSchema.safeParse({ query: " a " }))).toBe(
      "Enter your school’s address or name.",
    );
  });

  it("accepts a 6-digit code with spaces and strips them", () => {
    expect(codeVerifySchema.parse({ code: "123 456" }).code).toBe("123456");
    expect(firstMessage(codeVerifySchema.safeParse({ code: "12345" }))).toBe(
      "Enter the 6-digit code from the SMS.",
    );
  });

  it("uses the same identifier rules for password resets", () => {
    expect(forgotPasswordSchema.safeParse({ identifier: "0248135520" }).success).toBe(true);
  });
});
