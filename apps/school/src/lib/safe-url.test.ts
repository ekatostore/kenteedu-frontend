import { describe, expect, it } from "vitest";

import { checkoutUrl, webLink } from "./safe-url";

const HERE = "https://northbridge.kenteedu.com";

describe("addresses the app follows", () => {
  it("goes to Paystack or stays in the app to pay", () => {
    expect(checkoutUrl("https://checkout.paystack.com/abc123", HERE)).toBe(
      "https://checkout.paystack.com/abc123",
    );
    expect(checkoutUrl("/settings/subscription?checkout=KE-1", HERE)).toBe(
      `${HERE}/settings/subscription?checkout=KE-1`,
    );
    expect(checkoutUrl("https://paystack.com.evil.example/pay", HERE)).toBe(null);
    expect(checkoutUrl("http://checkout.paystack.com/abc", HERE)).toBe(null);
    expect(checkoutUrl("javascript:alert(1)", HERE)).toBe(null);
    expect(checkoutUrl("//evil.example/pay", HERE)).toBe(null);
    expect(checkoutUrl("", HERE)).toBe(null);
  });

  it("shows only web addresses as links", () => {
    expect(webLink("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(webLink("javascript:alert(1)")).toBe(null);
    expect(webLink("data:text/html,x")).toBe(null);
    expect(webLink("mailto:a@example.com")).toBe(null);
    expect(webLink(undefined)).toBe(null);
  });
});
