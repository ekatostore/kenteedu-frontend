import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";
import { yearlySaving, type Plan } from "@/config/pricing";
import { formatCedis, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CheckItem } from "./check-item";

/** One pricing plan. The featured (yearly) plan uses the dark brand surface and a saving badge. */
export function PlanCard({ plan, headingLevel = 3 }: { plan: Plan; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const featured = plan.featured;

  return (
    <article
      data-surface={featured ? "dark" : undefined}
      className={cn(
        "flex flex-col gap-5 rounded-3xl p-7 sm:p-9",
        featured ? "bg-brand text-white" : "border border-line bg-surface-raised text-ink",
      )}
    >
      {featured && (
        <Badge tone="accent" className="self-start">
          Save {formatPercent(yearlySaving())}
        </Badge>
      )}
      <Heading className="text-display-md">{plan.name}</Heading>

      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-display text-[3.5rem] leading-none font-semibold tabular-nums">
          {formatCedis(plan.pricePerStudent)}
        </span>
        <span className={cn("text-body-sm", featured ? "text-on-dark" : "text-muted")}>
          per student / {plan.period}
        </span>
      </p>
      <p className={cn("text-body-sm", featured ? "text-on-dark" : "text-muted")}>{plan.billing}</p>

      <ul className="flex flex-col gap-2.5 text-body-sm">
        {plan.perks.map((perk) => (
          <CheckItem key={perk} iconClassName={featured ? "text-accent" : undefined}>
            {perk}
          </CheckItem>
        ))}
      </ul>

      <div className="mt-auto pt-2">
        <Button
          asChild
          size="lg"
          variant={featured ? "primary" : "brand"}
          className="w-full sm:w-auto"
        >
          <Link href={`${primaryCta.href}?plan=${plan.id}`}>
            {primaryCta.label} <span className="sr-only">on the {plan.name}</span>
          </Link>
        </Button>
      </div>
    </article>
  );
}
