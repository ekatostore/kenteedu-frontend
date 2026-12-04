import { describe, expect, it } from "vitest";

import { greetingName } from "./greeting";

describe("greetingName", () => {
  it("prefers the display title, then the first name", () => {
    expect(greetingName("Ama Owusu", "Madam Owusu")).toBe("Madam Owusu");
    expect(greetingName("Kojo Mensah", " ")).toBe("Kojo");
  });
});
