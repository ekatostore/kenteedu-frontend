"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Plus, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";

import {
  schoolKeys,
  useProvisioning,
  useSchool,
  useStartProvisioning,
  type Provisioning,
  type SchoolDetail,
} from "./api";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type StepStatus = Provisioning["steps"][number]["status"];

const RUN_BADGE: Record<
  Provisioning["status"],
  { label: string; tone: "warning" | "success" | "danger" | "neutral" }
> = {
  queued: { label: "Queued", tone: "neutral" },
  running: { label: "Running", tone: "warning" },
  succeeded: { label: "Done", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};

function StepIcon({ status }: { status: StepStatus }) {
  if (status === "done" || status === "skipped") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          status === "done" ? "bg-success text-white" : "bg-success-soft text-success-ink",
        )}
      >
        <Check className="size-4" />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-danger text-white"
      >
        <X className="size-4" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center">
      <span
        className={cn(
          "h-7 w-1.5 rounded-full",
          status === "running"
            ? "animate-pulse bg-accent motion-reduce:animate-none"
            : "bg-accent-soft",
        )}
      />
    </span>
  );
}

const STATUS_WORDS: Record<StepStatus, string> = {
  pending: "waiting",
  running: "in progress",
  done: "done",
  skipped: "already done",
  failed: "failed",
};

function Steps({ run, school }: { run: Provisioning; school: SchoolDetail | undefined }) {
  return (
    <ol className="flex flex-col gap-4">
      <li className="flex items-start gap-3">
        <StepIcon status="done" />
        <div className="min-w-0 font-sans">
          <p className="text-body font-bold text-ink">School record created</p>
          {school && (
            <p className="text-caption text-muted">
              {school.name} · {school.slug}
            </p>
          )}
        </div>
      </li>
      {run.steps.map((step) => (
        <li key={step.key} className="flex items-start gap-3">
          <StepIcon status={step.status} />
          <div className="min-w-0 font-sans">
            <p
              className={cn(
                "text-body font-bold",
                step.status === "pending" ? "text-muted" : "text-ink",
                step.status === "failed" && "text-danger",
              )}
            >
              {step.label}
              <span className="sr-only">: {STATUS_WORDS[step.status]}</span>
            </p>
            {step.detail && <p className="text-caption break-words text-muted">{step.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function LiveLog({ run }: { run: Provisioning }) {
  const box = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const element = box.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [run.log]);
  const badge = RUN_BADGE[run.status];
  return (
    <Card aria-labelledby="log-heading">
      <CardHeader>
        <CardTitle id="log-heading">Live log</CardTitle>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </CardHeader>
      <pre
        ref={box}
        role="log"
        aria-live="off"
        aria-label="Setup log"
        className="max-h-80 overflow-auto rounded-xl bg-ink-deep p-4 font-mono text-caption leading-relaxed whitespace-pre-wrap text-on-dark"
      >
        {run.log.trim() || "Waiting for the job to start…"}
      </pre>
    </Card>
  );
}

function Summary({ run, schoolId }: { run: Provisioning; schoolId: string }) {
  const { can } = useSession();
  const facts = [
    ["Sign-in address", run.summary.sign_in_address],
    ["Database", run.summary.database],
    ["Plan", run.summary.plan ?? "—"],
    ["Admin", run.summary.admin],
  ] as const;
  return (
    <Card aria-labelledby="summary-heading">
      <CardHeader>
        <CardTitle id="summary-heading">Summary</CardTitle>
      </CardHeader>
      <dl className="grid gap-x-6 gap-y-4 font-sans sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-caption text-muted">{label}</dt>
            <dd className="text-body-sm font-semibold break-words text-ink">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild variant="brand">
          <Link href={`/schools/${schoolId}`}>View school</Link>
        </Button>
        {can("schools.manage") && (
          <Button asChild variant="outline">
            <Link href="/schools/new">
              <Plus aria-hidden="true" /> Create another school
            </Link>
          </Button>
        )}
      </div>
    </Card>
  );
}

function Failure({ run, schoolId }: { run: Provisioning; schoolId: string }) {
  const { can } = useSession();
  const retry = useStartProvisioning(schoolId);
  const failed = run.steps.find((step) => step.status === "failed");
  return (
    <Alert
      tone="danger"
      role="alert"
      title={`Setup stopped${failed ? ` at “${failed.label}”` : ""}`}
    >
      <div className="flex flex-col items-start gap-3">
        {run.error && <p className="break-words">{run.error}</p>}
        <p>
          Nothing is undone. Retry carries on from the step that failed; the steps already done are
          skipped.
        </p>
        {can("schools.manage") && (
          <Button
            variant="brand"
            size="sm"
            loading={retry.isPending}
            loadingText="Retrying…"
            onClick={() => retry.mutate()}
          >
            <RotateCcw aria-hidden="true" /> Retry
          </Button>
        )}
        {retry.isError && <p>{retry.error.message}</p>}
      </div>
    </Alert>
  );
}

function ProvisioningView({ id }: { id: string }) {
  const client = useQueryClient();
  const run = useProvisioning(id);
  const school = useSchool(id);
  const name = school.data?.name;
  const status = run.data?.status;

  // When the job ends, the school's status and database have changed too.
  useEffect(() => {
    if (status === "succeeded" || status === "failed") {
      void client.invalidateQueries({ queryKey: schoolKeys.school(id) });
      void client.invalidateQueries({ queryKey: [...schoolKeys.all, "list"] });
    }
  }, [status, client, id]);

  return (
    <>
      <PageHeader
        eyebrow="Tenants / Create school / Setup"
        title={name ? `Setting up ${name}` : "Setting up the school"}
        description="This usually takes under a minute. You can leave this page."
      />

      {run.isPending && (
        <div role="status" aria-label="Loading the setup" className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      )}

      {run.isError && (
        <div className="flex max-w-xl flex-col gap-4">
          <Alert tone="danger" role="alert" title="We couldn’t load the setup">
            {run.error instanceof ApiError && run.error.status === 404
              ? "This school hasn’t been set up yet. It may be a draft."
              : run.error.message}
          </Alert>
          <Button asChild variant="outline" className="self-start">
            <Link href={`/schools/${id}`}>Go to the school</Link>
          </Button>
        </div>
      )}

      {run.data && (
        <div className="flex flex-col gap-6">
          {run.data.status === "failed" && <Failure run={run.data} schoolId={id} />}
          {run.data.status === "succeeded" && (
            <Alert tone="success" role="status" title="The school is ready">
              {run.data.summary.sign_in_address} is live. The administrator has been invited to set
              a password.
            </Alert>
          )}
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card aria-labelledby="progress-heading">
              <CardHeader>
                <CardTitle id="progress-heading">Progress</CardTitle>
              </CardHeader>
              <div className="mb-6 flex items-center gap-4">
                <div
                  role="progressbar"
                  aria-label="Setup progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={run.data.progress}
                  className="h-3 flex-1 overflow-hidden rounded-full bg-surface-muted"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-500",
                      run.data.status === "failed"
                        ? "bg-danger"
                        : run.data.status === "succeeded"
                          ? "bg-success"
                          : "bg-accent",
                    )}
                    style={{ width: `${run.data.progress}%` }}
                  />
                </div>
                <span className="font-sans text-title text-ink tabular-nums">
                  {run.data.progress}%
                </span>
              </div>
              <Steps run={run.data} school={school.data} />
            </Card>
            <div className="flex min-w-0 flex-col gap-6">
              <LiveLog run={run.data} />
              <Summary run={run.data} schoolId={id} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Screen 02/05: a new school's database being set up, step by step. */
export function ProvisioningPage({ id }: { id: string }) {
  return (
    <RequiresPermission permission="schools.view" title="Setting up a school">
      {UUID.test(id) ? (
        <ProvisioningView id={id} />
      ) : (
        <Alert tone="danger" role="alert" title="That school doesn’t exist">
          <Link href="/schools" className="font-bold underline">
            Back to schools
          </Link>
        </Alert>
      )}
    </RequiresPermission>
  );
}
