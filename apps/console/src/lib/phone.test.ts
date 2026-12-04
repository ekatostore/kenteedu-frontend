import { describe, expect, it } from "vitest";

import { internationalGhana, isGhanaPhone, telHref, whatsappHref } from "./phone";

describe("Ghana phone links", () => {
  it("reads numbers however the school typed them", () => {
    expect(internationalGhana("024 813 5520")).toBe("+233248135520");
    expect(internationalGhana("+233 24 813 5520")).toBe("+233248135520");
    expect(internationalGhana("233248135520")).toBe("+233248135520");
    expect(internationalGhana("+233 024 813 5520")).toBe("+233248135520");
  });

  it("gives up on numbers it can't dial", () => {
    expect(internationalGhana("12345")).toBeNull();
    expect(telHref("")).toBeNull();
    expect(whatsappHref("not a number")).toBeNull();
  });

  it("builds tel: and wa.me links", () => {
    expect(telHref("024 813 5520")).toBe("tel:+233248135520");
    expect(whatsappHref("024 813 5520")).toBe("https://wa.me/233248135520");
    expect(whatsappHref("024 813 5520", "Hello & welcome")).toBe(
      "https://wa.me/233248135520?text=Hello%20%26%20welcome",
    );
  });
});

describe("isGhanaPhone", () => {
  it("accepts mobile and fixed lines, as the API does", () => {
    expect(isGhanaPhone("030 330 1188")).toBe(true);
    expect(isGhanaPhone("024 990 1342")).toBe(true);
    expect(isGhanaPhone("+233 55 123 4567")).toBe(true);
    expect(isGhanaPhone("091 234 5678")).toBe(false);
    expect(isGhanaPhone("12345")).toBe(false);
  });
});
