const wholeNumber = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 });
const twoDecimals = new Intl.NumberFormat("en-GH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCedis(amount: number, { decimals }: { decimals?: boolean } = {}): string {
  const showDecimals = decimals ?? !Number.isInteger(amount);
  return `GH₵ ${(showDecimals ? twoDecimals : wholeNumber).format(amount)}`;
}

export function formatCount(value: number): string {
  return wholeNumber.format(value);
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
