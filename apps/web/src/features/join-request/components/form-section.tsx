import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface FormSectionProps {
  number: number;
  total: number;
  title: string;
  current: boolean;
  children: ReactNode;
}

export const stepHeadingId = (number: number) => `join-step-${number}`;

export function FormSection({ number, total, title, current, children }: FormSectionProps) {
  const headingId = stepHeadingId(number);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-7",
        !current && "max-md:hidden",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-brand text-label font-extrabold text-accent md:inline-flex"
        >
          {number}
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-eyebrow text-success uppercase md:hidden">
            Step {number} of {total}
          </p>
          <h2 id={headingId} tabIndex={-1} className="text-display-md focus-visible:outline-none">
            {title}
          </h2>
        </div>
      </div>
      {children}
    </section>
  );
}
