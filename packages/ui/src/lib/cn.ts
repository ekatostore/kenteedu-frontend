import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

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

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
