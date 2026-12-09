import { describe, expect, it } from "vitest";

import { senderFilterFrom } from "./api";
import { senderTone } from "./statuses";

describe("sender IDs", () => {
  it("colours each state", () => {
    expect(senderTone({ status: "pending", paused: false })).toBe("warning");
    expect(senderTone({ status: "approved", paused: false })).toBe("success");
    expect(senderTone({ status: "approved", paused: true })).toBe("danger");
    expect(senderTone({ status: "rejected", paused: false })).toBe("neutral");
  });

  it("reads the filter from the address, waiting by default", () => {
    expect(senderFilterFrom("paused")).toBe("paused");
    expect(senderFilterFrom(null)).toBe("pending");
    expect(senderFilterFrom("nonsense")).toBe("pending");
  });
});
