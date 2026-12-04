import { cn } from "@repo/ui/cn";

import type { Overview } from "./api";

type Mix = NonNullable<Overview["billing"]>["plan_mix"];

/** How many schools are on each plan (02/02). */
export function PlanMix({ mix }: { mix: Mix }) {
  const total = mix.reduce((sum, plan) => sum + plan.schools, 0);
  if (total === 0) {
    return <p className="font-sans text-body-sm text-muted">No schools are on a plan yet.</p>;
  }
  return (
    <ul className="flex flex-col gap-5 font-sans">
      {mix.map((plan, index) => {
        const share = Math.round((plan.schools / total) * 100);
        return (
          <li key={plan.code} className="grid grid-cols-[7rem_1fr_auto] items-center gap-4">
            <span className="text-body-sm font-semibold text-ink">{plan.label}</span>
            <span
              role="img"
              aria-label={`${share}% of schools`}
              className="h-2.5 overflow-hidden rounded-full bg-surface-muted"
            >
              <span
                className={cn("block h-full rounded-full", index % 2 ? "bg-brand" : "bg-accent")}
                style={{ width: `${share}%` }}
              />
            </span>
            <span className="text-right text-body-sm font-bold text-ink tabular-nums">
              {plan.schools} {plan.schools === 1 ? "school" : "schools"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
