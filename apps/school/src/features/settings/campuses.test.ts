import { describe, expect, it } from "vitest";

import { visibleTabs } from "./tabs";

describe("the Campuses tab", () => {
  it("shows only while Multi-Campus is on", () => {
    const everything = () => true;
    expect(visibleTabs(everything).some((tab) => tab.key === "campuses")).toBe(false);
    expect(visibleTabs(everything, ["multi-campus"]).map((tab) => tab.key)).toContain("campuses");
  });
});
