"use client";

import { KenteStripe } from "@repo/ui/kente-stripe";
import { useState } from "react";

import { useSession } from "@/features/auth/session";

import { greetingName } from "./greeting";

/**
 * The top of every dashboard (04/01): today's date and a greeting. The figures and widgets
 * for each role come with the dashboards stage.
 */
export function Welcome() {
  const { account } = useSession();
  const [today] = useState(() => new Date());
  const date = today.toLocaleDateString("en-GH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <section
      aria-labelledby="welcome-heading"
      className="overflow-hidden rounded-3xl bg-ink-deep text-on-dark"
    >
      <div className="flex flex-col gap-2 px-6 py-8 sm:px-10 sm:py-10">
        <p className="font-sans text-eyebrow tracking-[0.12em] text-on-dark-muted uppercase">
          {date}
        </p>
        <h1 id="welcome-heading" className="text-display-2xl text-white">
          Akwaaba, {greetingName(account.full_name, account.display_title)}.
        </h1>
        <p className="font-body text-lead">
          {account.calendar?.label
            ? `${account.school.name} · ${account.calendar.label}`
            : account.school.name}
        </p>
      </div>
      <KenteStripe size="sm" />
    </section>
  );
}
