"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { planBadge } from "@/features/schools/statuses";
import { cedis, longDate, parseDay } from "@/lib/format";

import { useRenewals, type Renewal } from "./api";
import { BillingShell } from "./billing-shell";
import { invoicePath } from "./create-invoice-dialog";
import { monthRange } from "./filters";
import { renewalTone } from "./statuses";

function monthName(day: string): string {
  const date = parseDay(day);
  return date.toLocaleDateString("en-GH", { month: "long", year: "numeric" });
}

/** Renewals by day, in date order: [{day, rows}]. */
export function groupRenewals(rows: readonly Renewal[]): { day: string; rows: Renewal[] }[] {
  const groups: { day: string; rows: Renewal[] }[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last && last.day === row.renews_on) last.rows.push(row);
    else groups.push({ day: row.renews_on, rows: [row] });
  }
  return groups;
}

function Renewals() {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [offset, setOffset] = useState(0);
  const { from, to } = monthRange(today, offset);
  const renewals = useRenewals(from, to);
  const groups = renewals.data ? groupRenewals(renewals.data.renewals) : [];

  return (
    <BillingShell>
      <Card className="flex flex-col gap-5" aria-labelledby="renewals-month">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="renewals-month" className="text-display-md text-ink" aria-live="polite">
            Renewals in {monthName(from)}
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={() => setOffset((o) => o - 1)}>
              <ArrowLeft aria-hidden="true" />
              <span className="sr-only">Previous month</span>
            </Button>
            {offset !== 0 && (
              <Button variant="outline" onClick={() => setOffset(0)}>
                This month
              </Button>
            )}
            <Button variant="outline" size="icon" onClick={() => setOffset((o) => o + 1)}>
              <ArrowRight aria-hidden="true" />
              <span className="sr-only">Next month</span>
            </Button>
          </div>
        </div>

        {renewals.isPending && <Skeleton className="h-48 rounded-lg" />}
        {renewals.isError && (
          <Alert tone="danger" role="alert" title="We couldn’t load the renewals">
            {renewals.error.message}
          </Alert>
        )}
        {renewals.data && groups.length === 0 && (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            No school renews this month.
          </p>
        )}
        {groups.length > 0 && (
          <ol className="flex flex-col gap-6" aria-busy={renewals.isPlaceholderData || undefined}>
            {groups.map((group) => (
              <li key={group.day}>
                <h3 className="mb-2 font-sans text-micro font-bold tracking-[0.12em] text-muted uppercase">
                  {longDate(parseDay(group.day))}
                </h3>
                <ul className="flex flex-col">
                  {group.rows.map((row) => {
                    const plan = planBadge(row.plan.label);
                    return (
                      <li
                        key={`${row.school.id}-${row.renews_on}`}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 font-sans last:border-0"
                      >
                        <Link
                          href={`/schools/${row.school.id}`}
                          className="min-w-48 flex-1 text-body-sm font-bold text-ink underline-offset-2 hover:underline"
                        >
                          {row.school.name}
                        </Link>
                        {plan && <Badge tone={plan.tone}>{plan.label}</Badge>}
                        <span className="w-28 text-right text-body-sm font-semibold text-ink tabular-nums">
                          {row.amount === null ? "—" : cedis(row.amount)}
                        </span>
                        <span className="w-32 text-body-sm">
                          {row.invoice ? (
                            <Link
                              href={invoicePath(row.invoice)}
                              className="text-success underline-offset-2 hover:underline"
                            >
                              {row.invoice}
                            </Link>
                          ) : (
                            <span className="text-muted">Not issued yet</span>
                          )}
                        </span>
                        <Badge tone={renewalTone(row.status)}>{row.status_label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </BillingShell>
  );
}

/** Screen 02/08, Renewal calendar: who renews when, month by month. */
export function RenewalsPage() {
  return (
    <RequiresPermission permission="billing.view" title="Subscriptions & invoices">
      <Renewals />
    </RequiresPermission>
  );
}
