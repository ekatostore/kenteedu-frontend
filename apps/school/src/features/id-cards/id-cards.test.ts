import { describe, expect, it } from "vitest";

import {
  cardOptionsFrom,
  cardQuery,
  cardSearch,
  cardsLine,
  initialsOf,
  pageCount,
} from "./id-cards";

describe("id cards", () => {
  it("keeps the options in the address", () => {
    const options = cardOptionsFrom(new URLSearchParams("class=c1&side=both&qr=0&layout=other"));
    expect(options).toEqual({ class: "c1", layout: "a4", side: "both", qr: false });
    expect(cardSearch(options)).toBe("?class=c1&side=both&qr=0");
    expect(cardQuery(options)).toEqual({ class: "c1", layout: "a4", side: "both", qr: "0" });
  });

  it("describes the print", () => {
    expect(cardsLine("JHS 2B", 38)).toBe("JHS 2B · 38 cards · CR80 card size (85.6 × 54 mm)");
    expect(pageCount(38, { layout: "a4", side: "front" })).toBe(5);
    expect(pageCount(38, { layout: "a4", side: "both" })).toBe(10);
    expect(pageCount(3, { layout: "card", side: "front" })).toBe(3);
    expect(initialsOf("Efua Ama Boateng")).toBe("EB");
    expect(initialsOf("Kofi")).toBe("K");
  });
});
