import { brand } from "@repo/ui/brand";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Clock, Lock, SearchX, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { env, siteUrl } from "@/config/env";

import type { Unavailable } from "./api";

const COPY: Record<Unavailable, { icon: ReactNode; title: string; body: string }> = {
  not_found: {
    icon: <SearchX aria-hidden="true" className="size-7" />,
    title: "There’s no school at this address",
    body: `Check the address your school gave you. It looks like yourschool.${env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN}.`,
  },
  setting_up: {
    icon: <Clock aria-hidden="true" className="size-7" />,
    title: "This school is still being set up",
    body: `The ${brand.name} team is creating it. You’ll get an email or text when it’s ready.`,
  },
  suspended: {
    icon: <Lock aria-hidden="true" className="size-7" />,
    title: "This school’s account is suspended",
    body: "Please contact the school office.",
  },
  updating: {
    icon: <Wrench aria-hidden="true" className="size-7" />,
    title: "We’re updating this school’s system",
    body: "It’s back in a few minutes. Please try again shortly.",
  },
};

/**
 * Shown instead of everything else when the API refuses the whole school. For a suspension
 * the message the platform team wrote is shown as well.
 */
export function SchoolUnavailable({
  reason,
  message,
  onRetry,
}: {
  reason: Unavailable;
  message?: string;
  onRetry?: () => void;
}) {
  const copy = COPY[reason];
  const findSchool = reason === "not_found";
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <KenteStripe size="sm" />
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="flex max-w-lg flex-col items-center gap-4 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-surface-sunken text-ink-soft">
            {copy.icon}
          </span>
          <h1 className="text-display-lg text-ink">{copy.title}</h1>
          <p className="font-body text-body text-ink-soft">
            {reason === "suspended" && message ? message : copy.body}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3 font-sans text-body-sm">
            {onRetry && !findSchool && (
              <button
                type="button"
                onClick={onRetry}
                className="hover-tint min-h-11 rounded-lg border border-field bg-surface-raised px-4 font-bold text-ink"
              >
                Try again
              </button>
            )}
            <a
              href={siteUrl(findSchool ? "/sign-in" : "/")}
              className="inline-flex min-h-11 items-center font-bold text-success underline underline-offset-2"
            >
              {findSchool ? "Find your school" : `Go to ${brand.name}`}
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
