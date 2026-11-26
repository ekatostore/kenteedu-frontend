"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { primaryCta } from "@/config/navigation";
import { annualCost, plans, TERMS_PER_YEAR } from "@/config/pricing";
import { formatCedis, formatCount } from "@/lib/format";

export const MIN_STUDENTS = 1;
export const MAX_STUDENTS = 5_000;
const SLIDER_MIN = 10;
const SLIDER_MAX = 3_000;
const DEFAULT_STUDENTS = 500;
const ANNOUNCE_DELAY_MS = 600;

function parseStudents(raw: string): number | null {
  const digits = raw.replace(/[\s,]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  return Number.parseInt(digits, 10);
}

function validationMessage(raw: string, students: number | null): string | undefined {
  if (raw.trim() === "") return "Enter the number of students in your school.";
  if (students === null || students < MIN_STUDENTS) return "Enter a whole number, like 650.";
  if (students > MAX_STUDENTS) {
    return `For more than ${formatCount(MAX_STUDENTS)} students, contact us for a quote.`;
  }
  return undefined;
}

/**
 * "What would it cost us?" — compares a year on the Term plan with the Yearly plan.
 * The number box and the slider stay in sync. Screen readers hear one summary after
 * the user stops typing, not every keystroke.
 */
export function PricingEstimator() {
  const sliderId = useId();
  const [raw, setRaw] = useState(String(DEFAULT_STUDENTS));
  const [announcement, setAnnouncement] = useState("");

  const students = parseStudents(raw);
  const error = validationMessage(raw, students);
  const valid = error === undefined && students !== null;
  const costs = valid ? annualCost(students) : null;
  const perTerm = valid ? students * plans.term.pricePerStudent : null;
  const saving = costs ? costs.term - costs.yearly : null;

  const summary =
    valid && costs && saving !== null
      ? `For ${formatCount(students)} students, the Term plan costs ${formatCedis(costs.term)} a year and the Yearly plan costs ${formatCedis(costs.yearly)}. Paying yearly saves ${formatCedis(saving)}.`
      : "";

  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(summary), ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [summary]);

  const sliderValue = Math.min(Math.max(students ?? DEFAULT_STUDENTS, SLIDER_MIN), SLIDER_MAX);
  const joinHref = valid
    ? `${primaryCta.href}?plan=yearly&students=${students}`
    : `${primaryCta.href}?plan=yearly`;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface-raised lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col gap-6 p-6 sm:p-9">
        <Field
          label="Number of students"
          hint="Count every enrolled student, from KG to SHS."
          error={error}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              autoComplete="off"
              value={raw}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setRaw(event.target.value)}
              className="max-w-48 font-display text-[1.75rem] font-semibold tabular-nums"
            />
          )}
        </Field>

        <div className="flex flex-col gap-2">
          <label htmlFor={sliderId} className="text-label text-ink-soft">
            Or drag to adjust
          </label>
          <input
            id={sliderId}
            type="range"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={10}
            value={sliderValue}
            aria-valuetext={`${formatCount(sliderValue)} students`}
            onChange={(event) => setRaw(event.target.value)}
            className="h-6 w-full cursor-pointer accent-success"
          />
          <div aria-hidden="true" className="flex justify-between text-caption text-muted">
            <span>{formatCount(SLIDER_MIN)}</span>
            <span>{formatCount(SLIDER_MAX)}+</span>
          </div>
        </div>
      </div>

      <div data-surface="dark" className="flex flex-col gap-6 bg-brand p-6 text-white sm:p-9">
        <h3 className="font-sans text-label tracking-[0.08em] text-on-dark-muted uppercase">
          Your estimate for one academic year
        </h3>

        {costs && perTerm !== null && saving !== null ? (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1 rounded-2xl bg-white/5 p-5">
                <dt className="text-body-sm text-on-dark">{plans.term.name}</dt>
                <dd className="font-display text-[2rem] leading-tight font-semibold tabular-nums">
                  {formatCedis(costs.term)}
                </dd>
                <dd className="text-caption text-on-dark-muted">
                  {formatCedis(perTerm)} per term × {TERMS_PER_YEAR} terms
                </dd>
              </div>
              <div className="flex flex-col gap-1 rounded-2xl bg-white/10 p-5 ring-1 ring-accent/60">
                <dt className="text-body-sm text-on-dark">{plans.yearly.name}</dt>
                <dd className="font-display text-[2rem] leading-tight font-semibold tabular-nums">
                  {formatCedis(costs.yearly)}
                </dd>
                <dd className="text-caption text-on-dark-muted">Paid once a year</dd>
              </div>
            </dl>
            <p className="text-lead">
              Paying yearly saves{" "}
              <strong className="font-bold text-accent">{formatCedis(saving)}</strong> a year.
            </p>
          </>
        ) : (
          <p className="text-lead text-on-dark">
            Enter your number of students to see what each plan would cost.
          </p>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button asChild size="lg">
            <Link href={joinHref}>
              {primaryCta.label}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <p className="text-caption text-on-dark-muted">Prices in Ghana cedis. No setup fee.</p>
        </div>

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </div>
  );
}
