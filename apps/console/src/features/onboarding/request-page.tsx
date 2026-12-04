"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, CalendarDays, Check, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { clock, daysAgo, dayMonth } from "@/lib/format";

import { ActivityCard } from "./activity-card";
import { useRequest, useRequestSummary, useTransition, type RequestDetail } from "./api";
import { DeclineDialog } from "./decline-dialog";
import { DemosCard } from "./demos-card";
import { NotesCard } from "./notes-card";
import { changeError, OwnerStageCard } from "./owner-stage-card";
import { ContactCard, NeedsCard, SchoolCard } from "./request-cards";
import { ScheduleDemoDialog } from "./schedule-demo-dialog";
import { StageStepper } from "./stage-stepper";
import { isOpen, planBadge, STAGE_TONES } from "./stages";

/** "received today 12:43", "received yesterday 16:20", "received on 20 Nov at 09:05". */
export function receivedText(value: string, now: Date = new Date()): string {
  const days = daysAgo(value, now);
  if (days <= 0) return `received today ${clock(value)}`;
  if (days === 1) return `received yesterday ${clock(value)}`;
  return `received on ${dayMonth(new Date(value))} at ${clock(value)}`;
}

/** Where "Approve & create school" leads: the create-school form, filled in from the request. */
export function createSchoolPath(requestId: string): string {
  return `/schools/new?request=${requestId}`;
}

function Header({
  request,
  onDecline,
  onSchedule,
}: {
  request: RequestDetail;
  onDecline: () => void;
  onSchedule: () => void;
}) {
  const router = useRouter();
  const { can } = useSession();
  const transition = useTransition(request.id);
  const [now] = useState(() => new Date());
  const manage = can("onboarding.manage");
  const next = new Set(request.next_stages.map((option) => option.stage));
  const plan = planBadge(request.plan);
  const createsSchools = can("schools.manage");

  function approve() {
    if (request.stage === "approved") {
      router.push(createSchoolPath(request.id));
      return;
    }
    transition.mutate(
      { to: "approved", expected: request.stage },
      { onSuccess: () => createsSchools && router.push(createSchoolPath(request.id)) },
    );
  }

  const showApprove =
    manage && (next.has("approved") || (request.stage === "approved" && createsSchools));
  const approveLabel =
    request.stage === "approved"
      ? "Create school"
      : createsSchools
        ? "Approve & create school"
        : "Approve";

  return (
    <section
      aria-labelledby="request-title"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-sans text-body-sm text-muted">
            {request.reference} · {receivedText(request.received_at, now)} from the website
          </p>
          <h1 id="request-title" className="text-display-xl text-ink">
            {request.school_name}
          </h1>
          <ul className="flex flex-wrap gap-2" aria-label="Summary">
            <li>
              <Badge tone={STAGE_TONES[request.stage]}>{request.stage_label}</Badge>
            </li>
            <li>
              <Badge tone={plan.tone}>{plan.label}</Badge>
            </li>
            {request.student_band_label && (
              <li>
                <Badge>{request.student_band_label} students</Badge>
              </li>
            )}
          </ul>
        </div>

        {manage && (
          <div className="flex flex-wrap items-center gap-3">
            {next.has("declined") && (
              <Button variant="outline" className="text-danger" onClick={onDecline}>
                Decline
              </Button>
            )}
            {request.stage === "declined" && next.has("contacted") && (
              <Button
                variant="outline"
                loading={transition.isPending}
                loadingText="Reopening…"
                onClick={() => transition.mutate({ to: "contacted", expected: "declined" })}
              >
                <RotateCcw aria-hidden="true" /> Reopen
              </Button>
            )}
            {isOpen(request.stage) && (
              <Button variant="outline" onClick={onSchedule}>
                <CalendarDays aria-hidden="true" /> Schedule demo
              </Button>
            )}
            {showApprove && (
              <Button loading={transition.isPending} loadingText="Approving…" onClick={approve}>
                <Check aria-hidden="true" /> {approveLabel}
              </Button>
            )}
          </div>
        )}
      </div>

      {transition.isError && (
        <Alert tone="danger" role="alert">
          {changeError(transition.error)}
        </Alert>
      )}
      {request.stage === "declined" && (
        <Alert tone="danger" title="Declined">
          {request.decline_reason || "No reason was given."}
        </Alert>
      )}
    </section>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading the request" className="flex flex-col gap-6">
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-11 rounded-lg" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/onboarding"
      className="mb-5 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Onboarding requests
    </Link>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function NotFound() {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <BackLink />
      <Alert tone="danger" role="alert" title="That request doesn’t exist">
        It may have been mistyped. Find it in the list instead.
      </Alert>
    </div>
  );
}

function RequestView({ id }: { id: string }) {
  const request = useRequest(id);
  const summary = useRequestSummary();
  const [declining, setDeclining] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (request.isPending) return <Loading />;

  if (request.isError) {
    if (request.error instanceof ApiError && request.error.status === 404) return <NotFound />;
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <BackLink />
        <Alert tone="danger" role="alert" title="We couldn’t load the request">
          {request.error.message}
        </Alert>
        <Button variant="outline" className="self-start" onClick={() => void request.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const data = request.data;
  return (
    <>
      <BackLink />
      <div className="flex flex-col gap-6">
        <Header
          request={data}
          onDecline={() => setDeclining(true)}
          onSchedule={() => {
            setNotice(null);
            setScheduling(true);
          }}
        />

        {notice && (
          <Alert tone="success" role="status">
            {notice}
          </Alert>
        )}

        <StageStepper request={data} />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            <SchoolCard request={data} />
            <ContactCard request={data} />
            <NeedsCard request={data} />
            <DemosCard demos={data.demos} requestId={data.id} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <OwnerStageCard
              request={data}
              team={summary.data?.team ?? []}
              onDecline={() => setDeclining(true)}
            />
            <NotesCard requestId={data.id} />
            <ActivityCard requestId={data.id} />
          </div>
        </div>
      </div>

      <DeclineDialog request={data} open={declining} onOpenChange={setDeclining} />
      <ScheduleDemoDialog
        request={data}
        open={scheduling}
        onOpenChange={setScheduling}
        onBooked={setNotice}
      />
    </>
  );
}

/** Screen 02/12: one join request. */
export function RequestPage({ id }: { id: string }) {
  return (
    <RequiresPermission permission="onboarding.view" title="Onboarding request">
      {UUID.test(id) ? <RequestView id={id} /> : <NotFound />}
    </RequiresPermission>
  );
}
