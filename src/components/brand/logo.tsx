import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export interface LogoProps {
  /** onDark = white wordmark for brand/ink surfaces. */
  tone?: "onLight" | "onDark";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Placeholder logo: a gold tile with the first letter plus the wordmark.
 * TODO(brand): replace with the real logo (SVG) once the name is chosen.
 * Decorative by default — wrap it in a link with an accessible name where needed.
 */
export function Logo({ tone = "onLight", size = "md", className }: LogoProps) {
  const initial = siteConfig.name.charAt(0).toUpperCase();

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg bg-accent font-sans font-extrabold text-ink-deep",
          size === "md" ? "size-10 text-[1.125rem]" : "size-8 text-[0.9375rem]",
        )}
      >
        {initial}
      </span>
      <span
        className={cn(
          "font-display leading-none font-semibold",
          tone === "onDark" ? "text-white" : "text-ink",
          size === "md" ? "text-[1.5rem]" : "text-[1.25rem]",
        )}
      >
        {siteConfig.name}
      </span>
    </span>
  );
}
