const wholeNumber = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 });
const twoDecimals = new Intl.NumberFormat("en-GH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format an amount in Ghana cedis the way schools write it: "GH₵ 25", "GH₵ 1,250.50".
 * Whole amounts drop the decimals unless `decimals` is forced (e.g. invoices, balances).
 */
export function formatCedis(amount: number, { decimals }: { decimals?: boolean } = {}): string {
  const showDecimals = decimals ?? !Number.isInteger(amount);
  return `GH₵ ${(showDecimals ? twoDecimals : wholeNumber).format(amount)}`;
}

/** "1,248" */
export function formatCount(value: number): string {
  return wholeNumber.format(value);
}

/** 0.1333 → "13%" */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
