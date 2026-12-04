"use client";

import { Alert } from "@repo/ui/alert";
import { brand } from "@repo/ui/brand";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Plus } from "lucide-react";
import Link from "next/link";

import { useSession } from "@/features/auth/session";
import { cedisCompact, count, longDate } from "@/lib/format";

import { ActivityList } from "./activity-list";
import { schoolBreakdown, useOverview, type Overview } from "./api";
import { Infrastructure } from "./infrastructure";
import { PlanMix } from "./plan-mix";
import { RenewalsTable } from "./renewals-table";

function CardLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="font-sans text-body-sm font-bold text-success underline underline-offset-2"
    >
      {children}
    </Link>
  );
}

function Stats({ data }: { data: Overview }) {
  const billing = data.billing;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Schools"
        value={count(data.schools.total)}
        detail={schoolBreakdown(data.schools)}
        bar="green"
      />
      {billing ? (
        <>
          <StatCard
            label="Students managed"
            value={count(billing.students_billed)}
            detail="Across all tenants"
            bar="gold"
          />
          <StatCard
            label="Revenue this term"
            value={cedisCompact(billing.revenue_this_term.amount)}
            detail={`${billing.revenue_this_term.collected_percent}% collected`}
            bar="red"
          />
          <StatCard
            label="Renewals in 30 days"
            value={count(billing.renewals_30_days.count)}
            detail={`${cedisCompact(billing.renewals_30_days.due)} due`}
            bar="ink"
          />
        </>
      ) : (
        <StatCard
          label="New onboarding requests"
          value={count(data.onboarding.new)}
          detail={`${data.onboarding.in_progress} in progress · ${data.onboarding.approved} approved`}
          bar="gold"
        />
      )}
    </div>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading the overview" className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-36 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}

/** Screen 02: the platform overview. */
export function OverviewPage() {
  const { can } = useSession();
  const overview = useOverview();

  return (
    <>
      <PageHeader
        eyebrow="Platform"
        title="Platform overview"
        description={
          overview.data
            ? `All schools on ${brand.name} · ${longDate(overview.data.today)}`
            : `All schools on ${brand.name}`
        }
        actions={
          can("schools.manage") && (
            <Button asChild>
              <Link href="/schools/new">
                <Plus aria-hidden="true" /> Create school
              </Link>
            </Button>
          )
        }
      />

      {overview.isPending && <Loading />}

      {overview.isError && (
        <div className="flex max-w-xl flex-col gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t load the overview">
            {overview.error.message}
          </Alert>
          <Button variant="outline" className="self-start" onClick={() => void overview.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {overview.data && (
        <div className="flex flex-col gap-6">
          <Stats data={overview.data} />

          {overview.data.billing && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card aria-labelledby="renewals-heading">
                <CardHeader>
                  <CardTitle id="renewals-heading">Upcoming renewals</CardTitle>
                  <CardLink href="/billing/subscriptions">All subscriptions</CardLink>
                </CardHeader>
                <RenewalsTable renewals={overview.data.billing.upcoming_renewals} />
              </Card>
              <Card aria-labelledby="plan-mix-heading">
                <CardHeader>
                  <CardTitle id="plan-mix-heading">Plan mix</CardTitle>
                </CardHeader>
                <PlanMix mix={overview.data.billing.plan_mix} />
              </Card>
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card aria-labelledby="activity-heading">
              <CardHeader>
                <CardTitle id="activity-heading">Recent platform activity</CardTitle>
                {can("audit.view") && <CardLink href="/audit-log">Audit log</CardLink>}
              </CardHeader>
              {overview.data.recent_activity.length > 0 ? (
                <ActivityList items={overview.data.recent_activity} />
              ) : (
                <p className="font-sans text-body-sm text-muted">
                  {can("audit.view")
                    ? "Nothing has happened yet."
                    : "Activity is shown to people who can see the audit log."}
                </p>
              )}
            </Card>
            <Card aria-labelledby="infrastructure-heading">
              <CardHeader>
                <CardTitle id="infrastructure-heading">Infrastructure</CardTitle>
                {can("databases.manage") && <CardLink href="/databases">Databases</CardLink>}
              </CardHeader>
              <Infrastructure
                data={overview.data.infrastructure}
                jobs={overview.data.jobs.queued}
              />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
