import { describe, expect, it } from "vitest";

import { photoProblem } from "./photos";

describe("photos", () => {
  it("takes JPEG and PNG up to 5 MB", () => {
    expect(photoProblem({ type: "image/jpeg", size: 1_000_000 })).toBeNull();
    expect(photoProblem({ type: "image/heic", size: 1_000 })).toBe("Choose a JPEG or PNG photo.");
    expect(photoProblem({ type: "image/png", size: 6 * 1024 * 1024 })).toBe(
      "Photos can be up to 5 MB.",
    );
  });
});
