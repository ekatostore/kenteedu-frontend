/** Inventory: what the pages share that needs no React (tested in inventory.test.ts). */

export const MOVES = [
  { value: "received", label: "Receive", verb: "Received" },
  { value: "issued", label: "Issue", verb: "Issued" },
  { value: "returned", label: "Take back", verb: "Taken back" },
  { value: "adjusted", label: "Count", verb: "Counted" },
  { value: "written_off", label: "Write off", verb: "Written off" },
] as const;

export type MoveKind = (typeof MOVES)[number]["value"];

export const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
  { value: "broken", label: "Broken" },
] as const;

export const ASSET_STATUSES = [
  { value: "in_use", label: "In use" },
  { value: "in_store", label: "In store" },
  { value: "repair", label: "Away for repair" },
  { value: "missing", label: "Missing" },
  { value: "disposed", label: "Disposed of" },
] as const;

export const UNITS = ["pieces", "boxes", "packs", "reams", "pairs", "sets", "bottles", "litres"];

/** "85.00" → "GH₵ 85", null → "" */
export function cedis(value: string | null | number): string {
  if (value === null || value === "") return "";
  const amount = Number(value);
  const places = Number.isInteger(amount) ? 0 : 2;
  return `GH₵ ${amount.toLocaleString("en-GH", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })}`;
}

/** What a student pays for this many: price × quantity, to the pesewa. */
export function chargeFor(price: string | null, quantity: number): string | null {
  if (!price || quantity <= 0) return null;
  return (Math.round(Number(price) * 100 * quantity) / 100).toFixed(2);
}

/** "+50", "−130" (a true minus sign). */
export function signed(quantity: number): string {
  if (quantity > 0) return `+${quantity}`;
  if (quantity < 0) return `−${Math.abs(quantity)}`;
  return "0";
}

/** Who a movement went to or came from. */
export function partyOf(movement: {
  student: { name: string } | null;
  staff: { full_name: string } | null;
  other: string;
  supplier: string;
}): string {
  return (
    movement.student?.name ?? movement.staff?.full_name ?? (movement.other || movement.supplier)
  );
}

/** Each line issues what was asked for, or what's in stock if that's less. */
export function issueDefaults(
  lines: { id: number; quantity: number; in_stock: number }[],
): Record<number, string> {
  return Object.fromEntries(
    lines.map((line) => [line.id, String(Math.max(0, Math.min(line.quantity, line.in_stock)))]),
  );
}
