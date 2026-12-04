/**
 * Brand values for generated images (Open Graph cards, icons). The image renderer can't read
 * CSS variables, so these mirror packages/ui/src/styles/tokens.css — keep the two in sync.
 */
export const ogColors = {
  brand: "#123b2a",
  accent: "#e3a72f",
  accentForeground: "#1e1d19",
  surface: "#fbf6ea",
  onDark: "#e3dac2",
  inkDeep: "#16150f",
  kenteGold: "#e3a72f",
  kenteGreen: "#1e6b43",
  kenteRed: "#b23a2e",
  kenteBlack: "#111111",
} as const;

/** One repeat of the Kente stripe as [colour, width in px] — matches --kente-pattern. */
export const kenteRepeat: ReadonlyArray<readonly [string, number]> = [
  [ogColors.kenteGold, 22],
  [ogColors.kenteGreen, 8],
  [ogColors.kenteGold, 16],
  [ogColors.kenteRed, 6],
  [ogColors.kenteBlack, 4],
];
