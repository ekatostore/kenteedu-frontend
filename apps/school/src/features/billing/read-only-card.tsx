"use client";

import { Button } from "@repo/ui/button";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Check, Lock, MessageSquare, X } from "lucide-react";
import Link from "next/link";

import { siteUrl } from "@/config/env";
import { useSession } from "@/features/auth/session";
import { cedis, toAmount } from "@/lib/format";

import { useBilling } from "./api";

const AVAILABLE = ["View all records", "Download report cards", "Export data (CSV)"];
const PAUSED = [
  "Attendance and grade entry",
  "New admissions and payments",
  "SMS and email sending",
];

const RENEW = "/settings/subscription/renew";

/** The two buttons: renew the plan the school is on, or switch and save. */
function RenewButtons() {
  const billing = useBilling();
  const page = billing.data;
  if (!page) return null;
  const current = page.plans.find((plan) => plan.current);
  const saver = page.plans.find((plan) => !plan.current && plan.saving_percent > 0);
  const owed = page.history.find((invoice) => toAmount(invoice.balance) > 0);
  return (
    <div className="flex flex-wrap gap-3">
      {current && (
        <Button asChild>
          <Link href={`${RENEW}?plan=${encodeURIComponent(current.code)}`}>
            {owed ? `Renew ${current.label} · ${cedis(owed.balance)}` : `Renew ${current.label}`}
          </Link>
        </Button>
      )}
      {saver && (
        <Button asChild variant="brand">
          <Link href={`${RENEW}?plan=${encodeURIComponent(saver.code)}`}>
            {`Switch to ${saver.label.replace(/ plan$/i, "")} · save ${saver.saving_percent}%`}
          </Link>
        </Button>
      )}
    </div>
  );
}

/**
 * 09/09: the subscription ended and the grace period is over. Everything can be looked at
 * and exported, nothing changed, until someone renews (the API answers 403 school_read_only).
 */
export function ReadOnlyCard() {
  const { account, can } = useSession();
  if (!account.school.read_only) return null;
  const canRenew = can("settings", "edit");
  return (
    <section
      aria-labelledby="read-only-heading"
      className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-surface-raised"
    >
      <KenteStripe size="sm" />
      <div className="flex flex-col gap-6 px-6 py-8 sm:px-12 sm:py-10">
        <span
          aria-hidden="true"
          className="flex size-16 items-center justify-center rounded-2xl bg-danger-soft text-danger"
        >
          <Lock className="size-7" />
        </span>
        <div className="flex flex-col gap-3">
          <h2 id="read-only-heading" className="text-display-xl text-ink">
            {`Renew to keep running ${account.school.name}`}
          </h2>
          <p className="font-body text-body text-ink-soft">
            Your data is safe in your school’s database. Until you renew, staff and parents can view
            and export records but can’t add or change anything.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-success-soft p-5 font-sans">
            <h3 className="mb-2 text-title font-bold text-success-ink">Still available</h3>
            <ul className="flex flex-col gap-2 text-body-sm text-ink">
              {AVAILABLE.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-danger-soft p-5 font-sans">
            <h3 className="mb-2 text-title font-bold text-danger-ink">Paused</h3>
            <ul className="flex flex-col gap-2 text-body-sm text-ink">
              {PAUSED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <X aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        {canRenew ? (
          <RenewButtons />
        ) : (
          <p className="font-sans text-body-sm text-ink-soft">
            A school admin can renew from Settings → Subscription.
          </p>
        )}
        <a
          href={siteUrl("/contact")}
          className="inline-flex min-h-11 items-center gap-2 self-start font-sans text-body-sm font-bold text-success underline-offset-2 hover:underline"
        >
          <MessageSquare aria-hidden="true" className="size-5" />
          Contact KenteEdu
        </a>
      </div>
    </section>
  );
}
