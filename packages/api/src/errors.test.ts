import { describe, expect, it } from "vitest";

import { toApiError } from "./errors";

describe("toApiError", () => {
  it("reads nested fields and lists of nested objects", () => {
    const error = toApiError(400, {
      code: "invalid",
      detail: "Please check the highlighted fields.",
      admin: { email: ["Enter a valid email address."] },
      plans: [{}, { price_per_student: ["Ensure this value is greater than or equal to 0."] }],
    });
    expect(error.fieldErrors).toEqual({
      "admin.email": ["Enter a valid email address."],
      "plans.1.price_per_student": ["Ensure this value is greater than or equal to 0."],
    });
    expect(error.code).toBe("invalid");
  });

  it("keeps fields named like the envelope under field_errors", () => {
    const error = toApiError(400, {
      code: "invalid",
      detail: "Check the subject.",
      field_errors: { code: ["That code is taken."] },
    });
    expect(error.fieldErrors).toEqual({ code: ["That code is taken."] });
    expect(error.message).toBe("Check the subject.");
  });
});
