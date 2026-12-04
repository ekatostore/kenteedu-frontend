import { cn } from "../lib/cn";

const tones = [
  "bg-accent-soft text-accent-ink",
  "bg-success-soft text-success-ink",
  "bg-danger-soft text-danger-ink",
  "bg-info-soft text-info-ink",
  "bg-neutral-soft text-neutral-ink",
] as const;

/** The first two words: "Tema International School" → "TI", "kumasiroyal" → "KU" (02/02). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
}

/** The same name always gets the same colour. */
export function toneFor(key: string): (typeof tones)[number] {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length]!;
}

export interface AvatarProps {
  name: string;
  /** Picks the colour; defaults to the name. Use a stable id when names can change. */
  colorKey?: string;
  size?: "sm" | "md";
  className?: string;
}

/** Initials in a soft circle. Decorative: the name is always written next to it. */
export function Avatar({ name, colorKey, size = "md", className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="avatar"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-sans font-bold",
        size === "sm" ? "size-8 text-micro" : "size-10 text-label",
        toneFor(colorKey ?? name),
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
