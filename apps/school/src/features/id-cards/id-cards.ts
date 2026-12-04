/** Student ID cards (05/12): the options, kept in the address. */

export const LAYOUTS = [
  { value: "a4", label: "8 per A4 sheet" },
  { value: "card", label: "1 per page (card printer)" },
] as const;

export const SIDES = [
  { value: "front", label: "Front" },
  { value: "back", label: "Back" },
  { value: "both", label: "Front and back" },
] as const;

export type Layout = (typeof LAYOUTS)[number]["value"];
export type Side = (typeof SIDES)[number]["value"];

export interface CardOptions {
  class: string;
  layout: Layout;
  side: Side;
  qr: boolean;
}

export function cardOptionsFrom(params: URLSearchParams): CardOptions {
  const layout = params.get("layout");
  const side = params.get("side");
  return {
    class: params.get("class") ?? "",
    layout: LAYOUTS.find((item) => item.value === layout)?.value ?? "a4",
    side: SIDES.find((item) => item.value === side)?.value ?? "front",
    qr: params.get("qr") !== "0",
  };
}

export function cardSearch(options: CardOptions): string {
  const params = new URLSearchParams();
  if (options.class) params.set("class", options.class);
  if (options.layout !== "a4") params.set("layout", options.layout);
  if (options.side !== "front") params.set("side", options.side);
  if (!options.qr) params.set("qr", "0");
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** GET students/id-cards/ */
export function cardQuery(options: CardOptions) {
  return {
    class: options.class,
    layout: options.layout,
    side: options.side,
    qr: options.qr ? "1" : "0",
  };
}

/** "JHS 2B · 38 cards · CR80 card size (85.6 × 54 mm)" */
export function cardsLine(className: string, cards: number): string {
  const many = cards === 1 ? "1 card" : `${cards.toLocaleString("en-GH")} cards`;
  return [className, many, "CR80 card size (85.6 × 54 mm)"].filter(Boolean).join(" · ");
}

/** Pages the PDF will have: 8 cards a sheet or one a page, and twice that for both sides. */
export function pageCount(cards: number, options: Pick<CardOptions, "layout" | "side">): number {
  const perSide = options.layout === "a4" ? Math.ceil(cards / 8) : cards;
  return options.side === "both" ? perSide * 2 : perSide;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}
