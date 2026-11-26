import { describe, expect, it } from "vitest";

import { isPlaceholder, mailtoHref, phoneHref, whatsappHref } from "./contact";

describe("contact links", () => {
  it("never links placeholders", () => {
    expect(isPlaceholder("[Phone number]")).toBe(true);
    expect(phoneHref("[Phone number]")).toBeNull();
    expect(whatsappHref("[WhatsApp number]")).toBeNull();
    expect(mailtoHref("[Support email]")).toBeNull();
  });

  it("builds tel:, wa.me and mailto: links from real details", () => {
    expect(phoneHref("030 123 4567")).toBe("tel:+233301234567");
    expect(whatsappHref("024 813 5520", "Hello")).toBe("https://wa.me/233248135520?text=Hello");
    expect(mailtoHref("hello@example.com", "Question")).toBe(
      "mailto:hello@example.com?subject=Question",
    );
  });

  it("rejects numbers that are not Ghanaian", () => {
    expect(phoneHref("+44 20 7946 0958")).toBeNull();
  });
});
