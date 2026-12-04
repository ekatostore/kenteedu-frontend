import { describe, expect, it } from "vitest";

import { serializeJsonLd } from "./json-ld";
import { homeJsonLd, organizationNode, pricingJsonLd } from "./schemas";

describe("structured data", () => {
  it("leaves placeholder contact details out", () => {
    const organization = JSON.parse(JSON.stringify(organizationNode())) as Record<string, unknown>;
    expect(organization).not.toHaveProperty("contactPoint");
    expect(organization).not.toHaveProperty("legalName");
    expect(JSON.stringify(organization)).not.toContain("[");
  });

  it("describes the plans in cedis", () => {
    const json = JSON.stringify(pricingJsonLd());
    expect(json).toContain('"priceCurrency":"GHS"');
    expect(json).toContain("per student per term");
  });

  it("includes every FAQ on the home page", () => {
    const data = homeJsonLd([{ question: "Q?", answer: "A." }]);
    expect(JSON.stringify(data)).toContain('"@type":"FAQPage"');
  });

  it("escapes < so the data can't close its script tag", () => {
    expect(serializeJsonLd({ text: "</script><b>" })).toBe('{"text":"\\u003c/script>\\u003cb>"}');
  });
});
