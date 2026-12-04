import type { ReactNode } from "react";

import { cn } from "../lib/cn";

export interface PageHeaderProps {
  /** The small line above the title, e.g. the section ("Platform", "Billing"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons on the right, e.g. "Create school". */
  actions?: ReactNode;
  className?: string;
}

/** Page title block used at the top of every app page. */
export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      data-slot="page-header"
      className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", className)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && <p className="font-sans text-body-sm text-muted">{eyebrow}</p>}
        <h1 className="text-display-xl text-ink">{title}</h1>
        {description && <p className="font-sans text-body text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
