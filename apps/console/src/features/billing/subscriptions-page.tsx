"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { planBadge } from "@/features/schools/statuses";
import { cedis, count, dayMonth, parseDay } from "@/lib/format";

import { usePricing, useSubscriptions, PAGE_SIZE, type SubscriptionRow } from "./api";
import { BillingShell } from "./billing-shell";
import { ChangePlanDialog } from "./change-plan-dialog";
import { SUBSCRIPTION_STATUSES, subscriptionTone } from "./statuses";
import { useListFilters } from "./use-list-filters";

function day(value: string | null): string {
  return value ? dayMonth(parseDay(value)) : "—";
}

function SubscriptionsTable({
  rows,
  onChangePlan,
}: {
  rows: SubscriptionRow[];
  onChangePlan: ((row: SubscriptionRow) => void) | null;
}) {
  const th = "px-3 py-3 font-bold";
  const td = "px-3 py-4 align-middle text-body-sm text-ink";
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
        <caption className="sr-only">Each school’s subscription</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Plan
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={`${th} text-right`}>
              Students billed
            </th>
            <th scope="col" className={th}>
              Renews
            </th>
            <th scope="col" className={`${th} text-right`}>
              Balance
            </th>
            {onChangePlan && (
              <th scope="col" className={th}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const plan = planBadge(row.plan.label);
            const owed = Number(row.balance) > 0;
            return (
              <tr key={row.school.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <Link
                    href={`/schools/${row.school.id}`}
                    className="font-bold underline-offset-2 hover:underline"
                  >
                    {row.school.name}
                  </Link>
                  <span className="block text-caption text-muted">{row.school.slug}</span>
                </td>
                <td className={td}>
                  {plan && <Badge tone={plan.tone}>{plan.label}</Badge>}
                  {row.next_plan && (
                    <span className="mt-1 block text-caption text-muted">
                      → {row.next_plan.label} at renewal
                    </span>
                  )}
                </td>
                <td className={td}>
                  <Badge tone={subscriptionTone(row.status, row.held)}>
                    {row.held === "lock"
                      ? "Locked"
                      : row.held === "read_only"
                        ? "Read-only"
                        : row.status_label}
                  </Badge>
                  {row.trial_ends_on && row.status === "trial" && (
                    <span className="mt-1 block text-caption text-muted">
                      until {day(row.trial_ends_on)}
                    </span>
                  )}
                </td>
                <td className={`${td} text-right tabular-nums`}>
                  {row.students_billed ? count(row.students_billed) : "—"}
                </td>
                <td className={`${td} whitespace-nowrap`}>{day(row.renews_on)}</td>
                <td
                  className={`${td} text-right whitespace-nowrap tabular-nums ${owed ? "font-bold text-danger" : "text-muted"}`}
                >
                  {owed ? cedis(row.balance) : "—"}
                </td>
                {onChangePlan && (
                  <td className={`${td} text-right`}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-success"
                      onClick={() => onChangePlan(row)}
                    >
                      Change plan<span className="sr-only">{` for ${row.school.name}`}</span>
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Subscriptions() {
  const { can } = useSession();
  const { filters, update, q, setQ } = useListFilters();
  const subscriptions = useSubscriptions(filters);
  const pricing = usePricing();
  const [changing, setChanging] = useState<{ id: string; name: string } | null>(null);

  return (
    <BillingShell>
      <Card className="flex flex-col gap-5" aria-label="Subscriptions">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="sub-search" className="sr-only">
              Search school
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="sub-search"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search school or subdomain"
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="sub-plan" className="font-sans text-label text-muted">
              Plan
            </label>
            <NativeSelect
              id="sub-plan"
              value={filters.plan}
              onChange={(event) => update({ plan: event.target.value })}
              wrapperClassName="w-44"
            >
              <option value="">All</option>
              {pricing.data?.plans.map((plan) => (
                <option key={plan.code} value={plan.code}>
                  {plan.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="sub-status" className="font-sans text-label text-muted">
              Status
            </label>
            <NativeSelect
              id="sub-status"
              value={filters.status}
              onChange={(event) => update({ status: event.target.value })}
              wrapperClassName="w-44"
            >
              {SUBSCRIPTION_STATUSES.map((status) => (
                <option key={status.code} value={status.code}>
                  {status.label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {subscriptions.isPending && (
          <div role="status" aria-label="Loading subscriptions" className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-14 rounded-lg" />
            ))}
          </div>
        )}
        {subscriptions.isError && (
          <Alert tone="danger" role="alert" title="We couldn’t load the subscriptions">
            {subscriptions.error.message}
          </Alert>
        )}
        {subscriptions.data &&
          (subscriptions.data.results.length > 0 ? (
            <div aria-busy={subscriptions.isPlaceholderData || undefined}>
              <SubscriptionsTable
                rows={subscriptions.data.results}
                onChangePlan={
                  can("billing.manage")
                    ? (row) => setChanging({ id: row.school.id, name: row.school.name })
                    : null
                }
              />
            </div>
          ) : (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              No subscriptions match.
            </p>
          ))}
        {subscriptions.data && subscriptions.data.count > 0 && (
          <Pagination
            page={subscriptions.data.page}
            pageSize={subscriptions.data.page_size || PAGE_SIZE}
            count={subscriptions.data.count}
            totalPages={subscriptions.data.total_pages}
            noun={subscriptions.data.count === 1 ? "subscription" : "subscriptions"}
            onPageChange={(page) => update({ page })}
          />
        )}
      </Card>
      <ChangePlanDialog
        school={changing}
        open={changing !== null}
        onOpenChange={(open) => !open && setChanging(null)}
      />
    </BillingShell>
  );
}

/** Screen 02/08, Subscriptions tab. */
export function SubscriptionsPage() {
  return (
    <RequiresPermission permission="billing.view" title="Subscriptions & invoices">
      <Subscriptions />
    </RequiresPermission>
  );
}
