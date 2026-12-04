import { cn } from "@repo/ui/cn";
import { Check } from "lucide-react";

import { dayMonth } from "@/lib/format";

import type { RequestDetail } from "./api";

/** The pipeline across the top of 02/12. Stages already passed get a tick and their date. */
export function StageStepper({ request }: { request: RequestDetail }) {
  const currentIndex = request.pipeline.findIndex((step) => step.current);
  return (
    <ol aria-label="Pipeline" className="grid gap-2 sm:grid-cols-5">
      {request.pipeline.map((step, index) => {
        const current = step.current;
        const passed =
          !current && step.reached_at !== null && (currentIndex === -1 || index < currentIndex);
        return (
          <li
            key={step.stage}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center font-sans text-label font-bold",
              current && "bg-brand text-brand-foreground",
              passed && "bg-success-soft text-success-ink",
              !current && !passed && "bg-surface-muted text-muted",
            )}
          >
            {passed && <Check aria-hidden="true" className="size-4 shrink-0" />}
            <span>{step.label}</span>
            {passed && step.reached_at && (
              <span className="font-normal">
                <span className="sr-only">, reached </span>
                <span aria-hidden="true">·</span> {dayMonth(new Date(step.reached_at))}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
