"use client";

import { isSessionEnded } from "@repo/api/query";
import { Alert } from "@repo/ui/alert";
import { brand } from "@repo/ui/brand";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { Skeleton } from "@repo/ui/skeleton";
import { Spinner } from "@repo/ui/spinner";
import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { siteUrl } from "@/config/env";
import { SessionProvider, useMe, useSession } from "@/features/auth/session";
import { unavailableReason, useSchoolBrand } from "@/features/school/api";
import { SchoolMark } from "@/features/school/school-mark";
import { SchoolUnavailable } from "@/features/school/school-unavailable";

import { useSetupState } from "./api";
import { around, STEPS, stepPath, type StepKey } from "./steps";

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface p-6">
      <div className="flex max-w-md flex-col items-start gap-4">{children}</div>
    </main>
  );
}

/** Who may run setup: a signed-in person who can edit settings, before launch. */
function SetupAccess({ children }: { children: ReactNode }) {
  const { account, can } = useSession();
  if (!can("settings", "edit")) {
    return (
      <Centered>
        <Alert tone="info" title="Setup is for school admins">
          Your role ({account.role.name}) can’t change the school’s setup.
        </Alert>
        <Button asChild variant="outline">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </Centered>
    );
  }
  if (account.setup.launched) {
    return (
      <Centered>
        <Alert tone="success" title={`${account.school.name} is already launched`}>
          Change anything from setup in Settings and Academic setup.
        </Alert>
        <Button asChild>
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </Centered>
    );
  }
  return children;
}

/** The session check for the setup pages (they sit outside the main app shell). */
export function SetupGate({ children }: { children: ReactNode }) {
  const me = useMe();
  const signedOut = me.isError && isSessionEnded(me.error);
  if (me.isSuccess) {
    return (
      <SessionProvider account={me.data}>
        <SetupAccess>{children}</SetupAccess>
      </SessionProvider>
    );
  }
  if (me.isError && !signedOut) {
    const reason = unavailableReason(me.error);
    if (reason) {
      return (
        <SchoolUnavailable
          reason={reason}
          message={me.error.message}
          onRetry={() => void me.refetch()}
        />
      );
    }
    return (
      <Centered>
        <Alert tone="danger" role="alert" title="We couldn’t open setup">
          {me.error.message}
        </Alert>
        <Button variant="outline" onClick={() => void me.refetch()}>
          Try again
        </Button>
      </Centered>
    );
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface">
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> {signedOut ? "Taking you to sign in…" : "Opening setup…"}
      </p>
    </main>
  );
}

/** The green panel of 03/03–08: the school, a welcome, and the six steps. */
function StepsPanel({ current }: { current: StepKey }) {
  const school = useSchoolBrand();
  const state = useSetupState();
  const done = new Set(state.data?.steps.filter((step) => step.done).map((step) => step.key));
  const name = school.data?.name ?? "Your school";
  return (
    <div className="flex h-full flex-col bg-brand text-on-dark">
      <KenteStripe size="sm" />
      <div className="flex flex-1 flex-col gap-8 px-6 py-8">
        <div className="flex items-center gap-3">
          <SchoolMark name={name} initial={school.data?.initial} logoUrl={school.data?.logo_url} />
          <p className="font-display text-title font-bold text-white">School setup</p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="font-display text-display-lg text-white">Let’s set up your school</p>
          <p className="font-body text-body-sm text-on-dark">
            Your account and database were created by the {brand.name} team. About 10 minutes to
            finish — you can change everything later in Settings.
          </p>
        </div>
        <nav aria-label="Setup steps">
          <ol className="flex flex-col gap-1">
            {STEPS.map((step, index) => {
              const isCurrent = step.key === current;
              const isDone = done.has(step.key) && !isCurrent;
              return (
                <li key={step.key}>
                  <Link
                    href={stepPath(step.key)}
                    aria-current={isCurrent ? "step" : undefined}
                    className="hover-tint flex min-h-14 items-center gap-3 rounded-xl px-2 [--tint:rgb(255_255_255/0.06)]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full font-sans text-label font-bold",
                        isCurrent
                          ? "bg-white text-ink"
                          : isDone
                            ? "bg-accent text-accent-foreground"
                            : "border border-white/30 text-on-dark",
                      )}
                    >
                      {isDone ? <Check className="size-4" /> : index + 1}
                    </span>
                    <span className="flex flex-col font-sans">
                      <span
                        className={cn(
                          "text-body-sm",
                          isCurrent ? "font-bold text-white" : "text-on-dark",
                        )}
                      >
                        {`${step.label}${isDone ? " (done)" : ""}`}
                      </span>
                      <span className="text-caption text-on-dark-muted">{step.hint}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
        <p className="mt-auto font-sans text-body-sm text-on-dark">
          Need help?{" "}
          <a
            href={siteUrl("/contact")}
            className="font-bold text-accent underline underline-offset-2"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}

/**
 * One step of the wizard: "Step 2 of 6", its title and lead, the step's cards, and the bar
 * at the bottom (Back · Save as draft · Continue).
 */
export function StepFrame({
  step,
  title,
  lead,
  children,
  footer,
}: {
  step: StepKey;
  title: string;
  lead: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { number, total } = around(step);
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-accent px-4 py-3 font-bold text-accent-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="lg:sticky lg:top-0 lg:h-dvh">
        <StepsPanel current={step} />
      </aside>
      <main id="main" tabIndex={-1} className="px-4 py-8 outline-none sm:px-8 sm:py-12 lg:px-14">
        <div className="mx-auto flex max-w-5xl flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="font-sans text-eyebrow tracking-[0.12em] text-success uppercase">
              Step {number} of {total}
            </p>
            <h1 className="text-display-xl text-ink">{title}</h1>
            <div className="font-body text-body text-ink-soft">{lead}</div>
          </div>
          {children}
          <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
            {footer}
          </div>
        </div>
      </main>
    </div>
  );
}

/** "← Back" to the previous step (nothing on this step is saved by going back). */
export function BackButton({ step }: { step: StepKey }) {
  const { previous } = around(step);
  if (!previous) return <span className="sm:mr-auto" />;
  return (
    <Button asChild variant="outline" className="sm:mr-auto">
      <Link href={stepPath(previous.key)}>
        <ArrowLeft aria-hidden="true" /> Back
      </Link>
    </Button>
  );
}

/** A card on a step page: a title, an optional lead, then the fields. */
export function StepCard({
  id,
  title,
  lead,
  action,
  children,
}: {
  id: string;
  title: string;
  lead?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-display-md text-ink">
            {title}
          </h2>
          {lead && <div className="font-sans text-body-sm text-muted">{lead}</div>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A step while its saved answers load. */
export function StepLoading({ step, title }: { step: StepKey; title: string }) {
  return (
    <StepFrame step={step} title={title} lead="" footer={<BackButton step={step} />}>
      <div role="status" aria-label="Loading this step" className="flex flex-col gap-6">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    </StepFrame>
  );
}

/** A step whose saved answers couldn't be loaded. */
export function StepError({
  step,
  title,
  message,
  onRetry,
}: {
  step: StepKey;
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <StepFrame step={step} title={title} lead="" footer={<BackButton step={step} />}>
      <Alert tone="danger" role="alert" title="We couldn’t load this step">
        {message}
      </Alert>
      <div>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </StepFrame>
  );
}
