"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { AlertTriangle, Check, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { longDate } from "@/lib/format";

import { termDates, yearDates } from "./academic";
import { useCloseScreen, useCloseTerm, useYears, type Closed, type CloseScreen } from "./api";
import {
  builtLink,
  carryValuesFrom,
  closeBody,
  CLOSE_STEPS,
  nextYears,
  termToClose,
  validateCarry,
  warningsIn,
  type CarryErrors,
  type CarryValues,
  type CloseStep,
} from "./close-term";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const bar =
  "sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end";

function Steps({ step }: { step: CloseStep }) {
  const at = CLOSE_STEPS.findIndex((item) => item.key === step);
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {CLOSE_STEPS.map((item, index) => {
        const current = index === at;
        const done = index < at;
        return (
          <li
            key={item.key}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3 font-sans text-body font-bold",
              current
                ? "border-brand bg-brand text-on-dark"
                : "border-line bg-surface-raised text-ink",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-body-sm",
                current
                  ? "bg-accent text-accent-foreground"
                  : done
                    ? "bg-success-soft text-success-ink"
                    : "bg-surface-sunken text-ink-soft",
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            {item.label}
            {done && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Checks({ screen }: { screen: CloseScreen }) {
  return (
    <section aria-labelledby="checks-heading" className={card}>
      <h2 id="checks-heading" className="font-display text-title text-ink">
        Before you close
      </h2>
      <ul className="mt-4 flex flex-col">
        {screen.checks.map((check) => {
          const done = check.state === "done";
          return (
            <li
              key={check.key}
              className="flex flex-wrap items-center gap-4 border-b border-line py-4 last:border-0"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  done ? "bg-success-soft text-success-ink" : "bg-warning-soft text-warning-ink",
                )}
              >
                {done ? <Check className="size-5" /> : <AlertTriangle className="size-5" />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col font-sans">
                <p className="text-body font-bold text-ink">
                  {check.label}
                  <span className="sr-only">{done ? " (done)" : " (needs attention)"}</span>
                </p>
                <p className="text-body-sm text-ink-soft">{check.detail}</p>
              </div>
              {done ? (
                <Badge tone="success">Done</Badge>
              ) : check.action && builtLink(check.action.link) ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={check.action.link}>
                    {check.action.label}
                    <span className="sr-only">{`: ${check.label}`}</span>
                  </Link>
                </Button>
              ) : (
                <Badge tone="warning">To do</Badge>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CarryOver({
  screen,
  values,
  errors,
  onChange,
}: {
  screen: CloseScreen;
  values: CarryValues;
  errors: CarryErrors;
  onChange: (next: Partial<CarryValues>) => void;
}) {
  const years = useYears();
  const drafts = nextYears(years.data ?? []);
  const next = screen.next_term;
  return (
    <section aria-labelledby="carry-heading" className={card}>
      <h2 id="carry-heading" className="font-display text-title text-ink">
        {next ? `Carry over to ${next.name}` : "Start the new academic year"}
      </h2>
      {next ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Field id="carry-next" label="Next term">
            {(props) => (
              <Input
                {...props}
                readOnly
                value={[next.name, next.year].filter(Boolean).join(" · ")}
              />
            )}
          </Field>
          <Field id="carry-starts" label="Starts" required error={errors.starts_on}>
            {(props) => (
              <Input
                {...props}
                type="date"
                value={values.starts_on}
                onChange={(event) => onChange({ starts_on: event.target.value })}
              />
            )}
          </Field>
          <Field id="carry-ends" label="Ends" required error={errors.ends_on}>
            {(props) => (
              <Input
                {...props}
                type="date"
                value={values.ends_on}
                onChange={(event) => onChange({ ends_on: event.target.value })}
              />
            )}
          </Field>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <p className="font-sans text-body-sm text-ink-soft">
            {`${screen.term.name} is the last term of ${screen.term.year}. Closing it makes the new year current and ${screen.term.year} read-only. Promote students afterwards.`}
          </p>
          {years.isPending ? (
            <Skeleton className="h-12 rounded-lg" />
          ) : drafts.length === 0 ? (
            <Alert tone="warning" title="Set up the new year first">
              <span className="flex flex-col items-start gap-2">
                Create next year with its terms. It’s saved as a draft until you close this term.
                <Link href="/academic-setup/years/new" className="font-bold underline">
                  New academic year
                </Link>
              </span>
            </Alert>
          ) : (
            <Field id="carry-year" label="New academic year" required error={errors.year}>
              {(props) => (
                <NativeSelect
                  {...props}
                  value={values.year}
                  onChange={(event) => onChange({ year: event.target.value })}
                >
                  <option value="">Choose a year</option>
                  {drafts.map((year) => (
                    <option key={year.id} value={year.id}>
                      {`${year.name} · ${yearDates(year)}`}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
        </div>
      )}
      <div className="mt-5 flex flex-col gap-3">
        <Checkbox
          checked={values.keep_timetable}
          onChange={(event) => onChange({ keep_timetable: event.target.checked })}
          label="Keep the current timetable"
          description={`Each class’s published timetable is copied to ${next?.name ?? "the new year’s first term"}, unless it already has one.`}
        />
        <Checkbox
          checked={values.keep_teachers}
          onChange={(event) => onChange({ keep_teachers: event.target.checked })}
          label="Keep class and subject teachers"
          description="Untick to clear every class teacher and subject teacher, to assign them afresh."
        />
      </div>
    </section>
  );
}

function Confirm({ screen, values }: { screen: CloseScreen; values: CarryValues }) {
  const years = useYears();
  const warnings = warningsIn(screen.checks);
  const year = (years.data ?? []).find((item) => item.id === values.year);
  const items = [
    `Attendance and results for ${screen.term.name} lock. You can reopen it while ${screen.term.year} is the current year.`,
    screen.next_term
      ? `${screen.next_term.name} runs ${termDates({ starts_on: values.starts_on, ends_on: values.ends_on })} ${values.ends_on.slice(0, 4)}.`
      : year
        ? `${year.name} becomes the current year and ${screen.term.year} becomes read-only.`
        : null,
    values.keep_timetable ? "Published timetables carry over." : "Timetables don’t carry over.",
    values.keep_teachers
      ? "Class and subject teachers stay as they are."
      : "Every class teacher and subject teacher is cleared.",
  ].filter((item): item is string => Boolean(item));
  return (
    <section aria-labelledby="confirm-heading" className={card}>
      <h2 id="confirm-heading" className="font-display text-title text-ink">
        {`Close ${screen.term.name}?`}
      </h2>
      <ul className="mt-4 flex list-disc flex-col gap-2 ps-5 font-sans text-body-sm text-ink">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {warnings.length > 0 && (
        <Alert
          tone="warning"
          className="mt-4"
          title={`Closing with ${warnings.length} ${warnings.length === 1 ? "check" : "checks"} not done`}
        >
          {warnings.map((check) => `${check.label} (${check.detail})`).join(" · ")}
        </Alert>
      )}
    </section>
  );
}

function Done({ result }: { result: Closed }) {
  const { can } = useSession();
  const next = result.next_term;
  return (
    <section aria-labelledby="done-heading" className={card}>
      <h2 id="done-heading" className="font-display text-title text-ink">
        {`${result.term.name} is closed`}
      </h2>
      <ul className="mt-4 flex list-disc flex-col gap-2 ps-5 font-sans text-body-sm text-ink">
        {result.new_year && <li>{`${result.new_year.name} is now the current year.`}</li>}
        {next && <li>{`${next.name} starts ${longDate(next.starts_on)}.`}</li>}
        <li>
          {result.timetables_copied > 0
            ? `${result.timetables_copied} ${result.timetables_copied === 1 ? "timetable" : "timetables"} carried over.`
            : "No timetables were carried over."}
        </li>
        {result.teacher_assignments_cleared > 0 && (
          <li>{`${result.teacher_assignments_cleared} teacher assignments cleared.`}</li>
        )}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        {result.new_year && can("students", "edit") && (
          <Button asChild>
            <Link href="/students/promote">Promote students</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/academic-setup">Back to academic setup</Link>
        </Button>
      </div>
    </section>
  );
}

function Wizard({ screen, onClosed }: { screen: CloseScreen; onClosed: (result: Closed) => void }) {
  const years = useYears();
  const close = useCloseTerm();
  const [step, setStep] = useState<CloseStep>("checks");
  const [values, setValues] = useState<CarryValues>(() =>
    carryValuesFrom(screen, nextYears(years.data ?? [])),
  );
  const [errors, setErrors] = useState<CarryErrors>({});
  const warnings = warningsIn(screen.checks);
  const set = (next: Partial<CarryValues>) => setValues((current) => ({ ...current, ...next }));

  function submit() {
    close.mutate(
      { term: screen.term.id, body: closeBody(values, screen) },
      {
        onSuccess: onClosed,
        onError: (failure) => {
          if (failure instanceof ApiError && failure.code === "checks_failing") setStep("checks");
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Steps step={step} />
      {close.isError && (
        <Alert tone="danger" role="alert">
          {close.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      {step === "checks" && <Checks screen={screen} />}
      {step === "carry" && (
        <CarryOver screen={screen} values={values} errors={errors} onChange={set} />
      )}
      {step === "confirm" && <Confirm screen={screen} values={values} />}

      <div className={bar}>
        {step === "checks" ? (
          <>
            <Button asChild variant="ghost">
              <Link href="/academic-setup">Cancel</Link>
            </Button>
            {warnings.length > 0 ? (
              <Button
                variant="outline"
                className="text-danger-ink"
                onClick={() => setStep("carry")}
              >
                Close term anyway
              </Button>
            ) : (
              <Button onClick={() => setStep("carry")}>Continue</Button>
            )}
          </>
        ) : step === "carry" ? (
          <>
            <Button variant="ghost" onClick={() => setStep("checks")}>
              Back
            </Button>
            <Button
              onClick={() => {
                const found = validateCarry(values, screen);
                setErrors(found);
                if (Object.keys(found).length === 0) setStep("confirm");
              }}
            >
              Continue
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" disabled={close.isPending} onClick={() => setStep("carry")}>
              Back
            </Button>
            <Button loading={close.isPending} loadingText="Closing…" onClick={submit}>
              {`Close ${screen.term.name}`}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function CloseTerm() {
  const { account } = useSession();
  const params = useSearchParams();
  const years = useYears();
  const whole = account.role.data_scope === "all";
  const target = termToClose(years.data ?? []);
  const termId = params.get("term") ?? target?.term.id ?? "";
  const screen = useCloseScreen(termId, whole);
  const [result, setResult] = useState<Closed | null>(null);
  const data = screen.data;
  const title = result
    ? "Term closed"
    : data
      ? `Close ${data.term.name} & start ${data.next_term?.name ?? "the new year"}`
      : "Close term";

  return (
    <>
      <PageHeader
        eyebrow="Administration / Academic setup / Close term"
        title={title}
        description={
          result
            ? undefined
            : data
              ? `${data.term.year} · ${termDates(data.term)} · Checks run before a term is closed.`
              : "Checks run before a term is closed."
        }
        actions={
          data && !data.term.closed_at && !result ? (
            <Button
              variant="outline"
              disabled={screen.isFetching}
              onClick={() => void screen.refetch()}
            >
              <RefreshCw aria-hidden="true" /> Check again
            </Button>
          ) : undefined
        }
      />
      {result ? (
        <Done result={result} />
      ) : !whole ? (
        <Alert tone="info" title="Only whole-school staff close a term">
          Ask the head teacher or an administrator to close the term.
        </Alert>
      ) : years.isPending && !params.get("term") ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !termId ? (
        <Alert tone="info" title="No term to close">
          {years.isError
            ? years.error.message
            : "Every term of the current year is closed, or there’s no current year yet."}
        </Alert>
      ) : screen.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : screen.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t run the checks">
          {screen.error.message}
        </Alert>
      ) : screen.data.term.closed_at ? (
        <Alert tone="info" title={`${screen.data.term.name} is already closed`}>
          <span className="flex flex-col items-start gap-2">
            Its attendance and results are locked. You can reopen it from Academic setup.
            <Link href="/academic-setup" className="font-bold underline">
              Back to academic setup
            </Link>
          </span>
        </Alert>
      ) : years.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <Wizard key={screen.data.term.id} screen={screen.data} onClosed={setResult} />
      )}
    </>
  );
}

/** Close term & start the next (06/12). */
export function CloseTermPage() {
  return (
    <RequiresAccess module="academic_setup" action="edit">
      <CloseTerm />
    </RequiresAccess>
  );
}
