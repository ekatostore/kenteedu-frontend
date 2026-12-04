import { describe, expect, it } from "vitest";

import { keyBytes } from "@/features/notifications/push";

import { isIos } from "./install";

describe("the installable app", () => {
  it("knows an iPhone or iPad, which installs from the Share menu", () => {
    expect(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)")).toBe(true);
    // iPadOS says it's a Mac, but has a touch screen.
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isIos("Mozilla/5.0 (Linux; Android 14; SM-A145F)")).toBe(false);
  });

  it("turns the API's public key into the bytes the browser wants", () => {
    const bytes = keyBytes("BPy-_w");
    expect(Array.from(bytes)).toEqual([4, 252, 190, 255]);
  });
});
