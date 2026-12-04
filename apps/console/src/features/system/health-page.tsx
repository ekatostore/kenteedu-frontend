"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { CircleAlert, CircleCheck, CircleX, PlugZap, RefreshCw } from "lucide-react";

import { RequiresPermission } from "@/components/requires-permission";
import { stamp } from "@/lib/format";

import { useHealth, useProbe, type HealthCheck } from "./api";
import { areaStatus, sorted, verdict } from "./health";

const ICONS = { ok: CircleCheck, warn: CircleAlert, fail: CircleX } as const;
const COLOURS = { ok: "text-success", warn: "text-warning-ink", fail: "text-danger" } as const;
const TONES = { ok: "success", warn: "warning", fail: "danger" } as const;
const WORDS = { ok: "All good", warn: "Look at", fail: "Fix" } as const;

function Row({ check }: { check: HealthCheck }) {
  const Icon = ICONS[check.status];
  return (
    <li className="flex gap-3 py-3">
      <Icon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${COLOURS[check.status]}`} />
      <div className="flex min-w-0 flex-col gap-0.5 font-sans">
        <p className="text-body-sm font-semibold text-ink">
          <span className="sr-only">{`${WORDS[check.status]}: `}</span>
          {check.label}
        </p>
        {check.detail && <p className="text-caption break-words text-muted">{check.detail}</p>}
        {check.fix && check.status !== "ok" && (
          <p className="text-body-sm text-ink-soft">{check.fix}</p>
        )}
      </div>
    </li>
  );
}

function Health() {
  const health = useHealth();
  const probe = useProbe();
  if (health.isPending) {
    return (
      <div className="flex flex-col gap-6" role="status" aria-label="Checking">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (health.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t run the checks">
        {health.error.message}
      </Alert>
    );
  }
  const report = health.data;
  const summary = verdict(report.totals);
  return (
    <div className="flex flex-col gap-6">
      <Alert tone={summary.tone} title={summary.title}>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>
            {`${report.totals.ok} ok · ${report.totals.warn} to look at · ${report.totals.fail} to fix · `}
            {`${report.environment}, release ${report.release} · checked ${stamp(report.checked_at)}`}
          </span>
          <span className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={health.isFetching && !probe.isPending}
              onClick={() => void health.refetch()}
            >
              <RefreshCw aria-hidden="true" /> Check again
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={probe.isPending}
              loadingText="Trying the keys…"
              onClick={() => probe.mutate()}
            >
              <PlugZap aria-hidden="true" /> Try the providers’ keys
            </Button>
          </span>
        </span>
      </Alert>
      {probe.isError && (
        <Alert tone="danger" role="alert">
          {probe.error.message}
        </Alert>
      )}
      {!report.probed && (
        <p className="font-sans text-body-sm text-muted">
          These checks read the settings and the database. “Try the providers’ keys” also asks
          Resend, Arkesel, Paystack and the storage buckets whether the keys work.
        </p>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {report.areas.map((area) => {
          const status = areaStatus(area.checks);
          return (
            <Card key={area.key} aria-labelledby={`area-${area.key}`}>
              <CardHeader>
                <CardTitle id={`area-${area.key}`}>{area.label}</CardTitle>
                <Badge tone={TONES[status]}>{WORDS[status]}</Badge>
              </CardHeader>
              <ul className="flex flex-col divide-y divide-line">
                {sorted(area.checks).map((check) => (
                  <Row key={check.key} check={check} />
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      <p className="font-sans text-caption text-muted">
        The same checks run on the server with <code>python manage.py check_deploy</code> (
        <code>--probe</code> to try the keys).
      </p>
    </div>
  );
}

/** System health: is the platform ready for schools? (backend apps/core/readiness.py) */
export function HealthPage() {
  return (
    <RequiresPermission permission="settings.view" title="System health">
      <PageHeader
        eyebrow="Platform"
        title="System health"
        description="Settings, services and keys a live platform needs, and what to do about each."
      />
      <Health />
    </RequiresPermission>
  );
}
