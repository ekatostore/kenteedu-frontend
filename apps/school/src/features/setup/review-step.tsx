"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX, Pencil, Rocket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { meQueryKey } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, dayMonth, longDate } from "@/lib/format";

import { setupKeys, useLaunch, useReview, type LaunchResult, type Review } from "./api";
import { BackButton, StepError, StepFrame, StepLoading } from "./setup-shell";
import { stepByKey, stepPath, type StepKey } from "./steps";

const TITLE = "Review and launch";

function plural(value: number, one: string, many = `${one}s`): string {
  return `${value} ${value === 1 ? one : many}`;
}

function SummaryCard({
  id,
  title,
  step,
  children,
}: {
  id: string;
  title: string;
  step?: StepKey;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={id} className="text-title font-bold text-ink">
          {title}
        </h2>
        {step && (
          <Link
            href={stepPath(step)}
            aria-label={`Edit ${title.toLowerCase()}`}
            className="hover-tint inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 font-sans text-label font-bold text-success focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
        )}
      </div>
      <dl className="flex flex-col gap-2 font-sans text-body-sm">{children}</dl>
    </section>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

function Cards({ review }: { review: Review }) {
  const { profile, academic_year: year, modules, classes, team, subscription } = review;
  const first = year.first_term;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <SummaryCard id="review-profile" title="School profile" step="profile">
        <Line label="Name">{profile.name || "Not set"}</Line>
        {profile.short_name && <Line label="Short name">{profile.short_name}</Line>}
        <Line label="Type">{profile.type || "Not set"}</Line>
        {profile.ownership && <Line label="Ownership">{profile.ownership}</Line>}
        <Line label="Location">{profile.place || "Not set"}</Line>
        <Line label="Logo">{profile.logo ? "Uploaded" : "Not yet"}</Line>
      </SummaryCard>

      <SummaryCard id="review-year" title="Academic year" step="academic_year">
        <Line label="Year">{year.name ?? "Not set"}</Line>
        <Line label="Terms">{String(year.terms)}</Line>
        {first && (
          <Line
            label={first.name}
          >{`${dayMonth(first.starts_on)} – ${dayMonth(first.ends_on)}`}</Line>
        )}
        {year.grading && (
          <Line label="Grading">
            {`${year.grading.name} · ${year.grading.class_score_weight}/${year.grading.exam_weight}`}
          </Line>
        )}
      </SummaryCard>

      <SummaryCard id="review-modules" title="Modules" step="modules">
        <Line label="Core">{plural(modules.core, "module")}</Line>
        <Line label="Optional on">{modules.on.length > 0 ? modules.on.join(", ") : "None"}</Line>
        <Line label="Off">{String(modules.off.length)}</Line>
      </SummaryCard>

      <SummaryCard id="review-classes" title="Classes" step="classes">
        <Line label="Grade levels">{String(classes.grade_levels)}</Line>
        <Line label="Classes">{String(classes.classes)}</Line>
        <Line label="Places">{String(classes.capacity)}</Line>
        <Line label="Departments">{String(classes.departments)}</Line>
      </SummaryCard>

      <SummaryCard id="review-team" title="Team" step="team">
        <Line label="Invitations">{String(team.invitations)}</Line>
        <Line label="Roles">{team.roles.length > 0 ? team.roles.join(", ") : "None yet"}</Line>
      </SummaryCard>

      <SummaryCard id="review-plan" title="Subscription">
        {subscription ? (
          <>
            <Line label="Plan">{subscription.plan}</Line>
            <Line label="Price">
              {`${cedis(subscription.price_per_student)} per student per ${subscription.per}`}
            </Line>
            {subscription.trial_ends_on && (
              <Line label="Trial ends">{longDate(subscription.trial_ends_on)}</Line>
            )}
            {!subscription.trial_ends_on && subscription.renews_on && (
              <Line label="Renews">{longDate(subscription.renews_on)}</Line>
            )}
          </>
        ) : (
          <Line label="Plan">Set by the KenteEdu team</Line>
        )}
      </SummaryCard>
    </div>
  );
}

/** After launch: who was invited, and the way into the school. */
function Launched({ result }: { result: LaunchResult }) {
  const router = useRouter();
  const client = useQueryClient();
  const [leaving, setLeaving] = useState(false);
  const failed = result.invitations.filter((item) => !item.ok);
  const sent = result.invitations.length - failed.length;
  const target = result.redirect_to.startsWith("/") ? result.redirect_to : "/dashboard";

  async function open() {
    setLeaving(true);
    // The session now says the school is launched, so the app stops sending people to setup.
    client.removeQueries({ queryKey: setupKeys.all });
    await client.refetchQueries({ queryKey: meQueryKey });
    router.push(target);
  }

  return (
    <div className="flex flex-col gap-5">
      <Alert tone="success" role="status" title="Your school is live">
        {result.invitations.length === 0
          ? "Invite your team any time from Settings → Users."
          : `${plural(sent, "invitation")} sent.`}
      </Alert>
      {result.invitations.length > 0 && (
        <ul className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-5 font-sans text-body-sm">
          {result.invitations.map((item) => (
            <li key={item.full_name} className="flex items-start gap-2">
              {item.ok ? (
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
              )}
              <span className="text-ink">
                {item.ok
                  ? `${item.full_name} — invited`
                  : `${item.full_name} — not sent: ${item.error || "try again from Settings → Users"}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      {failed.length > 0 && (
        <p className="font-sans text-body-sm text-muted">
          You can send the ones that failed again from Settings → Users.
        </p>
      )}
      <div>
        <Button loading={leaving} loadingText="Opening…" onClick={() => void open()}>
          Go to the dashboard
        </Button>
      </div>
    </div>
  );
}

function ReviewBody({ review }: { review: Review }) {
  const launch = useLaunch();
  const [confirmed, setConfirmed] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const blocked = review.problems.length > 0;

  if (launch.isSuccess) {
    return (
      <StepFrame step="review" title="Welcome to your school" lead="Setup is done." footer={null}>
        <Launched result={launch.data} />
      </StepFrame>
    );
  }

  const failure = launch.error;
  const failureText =
    failure instanceof ApiError
      ? failure.message || FALLBACK_ERROR
      : failure
        ? FALLBACK_ERROR
        : null;

  function go() {
    if (!confirmed) {
      setUnconfirmed(true);
      return;
    }
    launch.mutate();
  }

  return (
    <StepFrame
      step="review"
      title={TITLE}
      lead="Check everything below. You can change any of it later in Settings."
      footer={
        <>
          <BackButton step="review" />
          <Button
            size="lg"
            disabled={blocked}
            loading={launch.isPending}
            loadingText="Launching…"
            onClick={go}
          >
            <Rocket aria-hidden="true" /> Launch school
          </Button>
        </>
      }
    >
      {blocked && (
        <Alert tone="warning" role="alert" title="A few things to finish first">
          <ul className="flex flex-col gap-1">
            {review.problems.map((problem) => {
              const target = stepByKey(problem.step);
              return (
                <li key={`${problem.step}-${problem.detail}`}>
                  {target ? (
                    <Link
                      href={stepPath(target.key)}
                      className="font-bold underline underline-offset-2"
                    >
                      {`${target.label}: ${problem.detail}`}
                    </Link>
                  ) : (
                    problem.detail
                  )}
                </li>
              );
            })}
          </ul>
        </Alert>
      )}
      {failureText && (
        <Alert tone="danger" role="alert" title="The school didn’t launch">
          {failureText}
        </Alert>
      )}

      <Cards review={review} />

      <section
        aria-labelledby="next-heading"
        className="flex flex-col gap-3 rounded-2xl bg-surface-subtle p-5 sm:p-7"
      >
        <h2 id="next-heading" className="text-display-md text-ink">
          What happens next
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 ps-5 font-body text-body-sm text-ink-soft">
          <li>Your school opens for everyone you invite, at its own address.</li>
          <li>
            {review.team.invitations > 0
              ? `${plural(review.team.invitations, "invitation")} go out by email or SMS.`
              : "Invite your team any time from Settings → Users."}
          </li>
          <li>Next, add your students and staff — one by one or from a spreadsheet.</li>
          <li>Grade levels and the year’s terms can still be changed in Academic setup.</li>
        </ul>
      </section>

      <Checkbox
        checked={confirmed}
        onChange={(event) => {
          setConfirmed(event.target.checked);
          if (event.target.checked) setUnconfirmed(false);
        }}
        aria-invalid={unconfirmed || undefined}
        aria-describedby={unconfirmed ? "confirm-error" : undefined}
        label="I’ve checked these details and I’m ready to launch the school."
      />
      {unconfirmed && (
        <p
          id="confirm-error"
          role="alert"
          className="font-sans text-caption font-semibold text-danger"
        >
          Tick the box to confirm before you launch.
        </p>
      )}
    </StepFrame>
  );
}

/** Step 6 (03/08): a summary of every step, then launch. */
export function ReviewStep() {
  const review = useReview();
  if (review.isPending) return <StepLoading step="review" title={TITLE} />;
  if (review.isError) {
    return (
      <StepError
        step="review"
        title={TITLE}
        message={review.error.message}
        onRetry={() => void review.refetch()}
      />
    );
  }
  return <ReviewBody review={review.data} />;
}
