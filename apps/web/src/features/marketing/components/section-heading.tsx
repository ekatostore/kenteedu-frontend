import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";

export interface SectionHeadingProps {
  /** Used for the section's aria-labelledby. */
  id: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: "start" | "center";
  className?: string;
}

/**
 * Eyebrow + H2 + lead. Colours adapt automatically inside a data-surface="dark" section
 * (gold eyebrow, white title), so the same component serves light and dark sections.
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
  align = "start",
  className,
}: SectionHeadingProps) {
  const centered = align === "center";

  return (
    <Reveal
      className={cn(
        "flex flex-col gap-3.5",
        centered && "mx-auto items-center text-center",
        className,
      )}
    >
      <p className="text-eyebrow text-success uppercase on-dark:text-accent">{eyebrow}</p>
      <h2 id={id} className="max-w-3xl text-display-lg text-ink on-dark:text-white">
        {title}
      </h2>
      {lead && (
        <p
          className={cn(
            "max-w-2xl text-lead text-muted on-dark:text-on-dark",
            centered && "mx-auto",
          )}
        >
          {lead}
        </p>
      )}
    </Reveal>
  );
}
