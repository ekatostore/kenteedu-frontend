import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface PageHeroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * The dark band at the top of every inner page (Request to join, Pricing, legal…).
 * It continues the header's brand surface, as in the design.
 */
export function PageHero({ eyebrow, title, lead, children, className }: PageHeroProps) {
  return (
    <section data-surface="dark" className={cn("bg-brand text-white", className)}>
      <div className="container-page flex flex-col gap-4 pt-8 pb-14 md:pt-10 md:pb-16">
        {eyebrow && <p className="text-eyebrow text-accent uppercase">{eyebrow}</p>}
        <h1 className="max-w-3xl text-display-xl">{title}</h1>
        {lead && <p className="max-w-2xl text-lead text-on-dark">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
