import { describe, expect, it } from "vitest";

import { findSchoolSchema } from "./schemas";

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? undefined : result.error?.issues[0]?.message;
}

describe("findSchoolSchema", () => {
  it("requires at least two characters to find a school", () => {
    expect(firstMessage(findSchoolSchema.safeParse({ query: " a " }))).toBe(
      "Enter your school’s address or name.",
    );
    expect(findSchoolSchema.parse({ query: "  Accra Grace " }).query).toBe("Accra Grace");
  });
});
