import { describe, expect, it } from "vitest";

import { filenameFrom } from "./download";

describe("filenameFrom", () => {
  it("reads the name the API gives the file", () => {
    expect(filenameFrom('attachment; filename="join-requests-2026-11-29.csv"')).toBe(
      "join-requests-2026-11-29.csv",
    );
    expect(filenameFrom("attachment; filename=audit.csv")).toBe("audit.csv");
    expect(filenameFrom("attachment; filename*=UTF-8''r%C3%A9sum%C3%A9.csv")).toBe("résumé.csv");
  });

  it("returns null when there's no name", () => {
    expect(filenameFrom(null)).toBeNull();
    expect(filenameFrom("inline")).toBeNull();
  });
});
