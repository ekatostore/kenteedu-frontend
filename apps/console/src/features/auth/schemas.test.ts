import { describe, expect, it } from "vitest";

import { inviteSchema, signInSchema } from "./schemas";

describe("signInSchema", () => {
  it("accepts a code typed with a space", () => {
    const result = signInSchema.parse({
      email: " selasi@kenteedu.com ",
      password: "secret",
      code: "123 456",
    });
    expect(result).toEqual({ email: "selasi@kenteedu.com", password: "secret", code: "123456" });
  });

  it("explains each problem", () => {
    const result = signInSchema.safeParse({ email: "", password: "", code: "12" });
    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((issue) => issue.message);
    expect(messages).toContain("Enter your work email.");
    expect(messages).toContain("Enter your password.");
    expect(messages).toContain("Enter the 6-digit code from your authenticator app.");
  });
});

describe("inviteSchema", () => {
  it("wants matching passwords of 10 characters or more", () => {
    const short = inviteSchema.safeParse({
      full_name: "Ama Owusu",
      password: "short",
      confirm: "short",
      code: "123456",
    });
    expect(short.success).toBe(false);
    const mismatch = inviteSchema.safeParse({
      full_name: "Ama Owusu",
      password: "long enough pass",
      confirm: "long enough pasz",
      code: "123456",
    });
    expect(mismatch.error?.issues[0]?.path).toEqual(["confirm"]);
  });
});
