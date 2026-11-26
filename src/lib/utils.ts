import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Our custom type sizes (src/styles/tokens.css, --text-*). tailwind-merge must know them:
 * otherwise it reads `text-body` as a text colour and deletes a real colour such as
 * `text-brand-foreground` — which is how green buttons ended up with black text.
 * Keep in sync with the --text-* tokens.
 */
export const typeScale = [
  "display-2xl",
  "display-xl",
  "display-lg",
  "display-md",
  "title",
  "lead",
  "body",
  "body-sm",
  "label",
  "caption",
  "eyebrow",
  "micro",
] as const;

const twMerge = extendTailwindMerge({ extend: { theme: { text: [...typeScale] } } });

/** Merge conditional class names and resolve conflicting Tailwind utilities. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
