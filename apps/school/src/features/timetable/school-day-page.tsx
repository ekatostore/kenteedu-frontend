"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Section } from "@/features/profile/security-cards";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import { useSaveSchoolDay, useSchoolDay, type SchoolDay } from "./api";
import { nextPeriod, schoolDayProblems, type PeriodRow } from "./timetable";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function SchoolDayForm({ data }: { data: SchoolDay }) {
  const router = useRouter();
  const save = useSaveSchoolDay();
  const [days, setDays] = useState(() => data.days.map((day) => day.day));
  const [periods, setPeriods] = useState<PeriodRow[]>(() =>
    data.periods.map((period) => ({
      id: period.id,
      starts_at: period.starts_at,
      ends_at: period.ends_at,
      kind: period.kind,
      label: period.label,
    })),
  );
  const [shown, setShown] = useState(false);
  // The API asks to confirm when lessons sit in the days or periods being removed.
  const [affected, setAffected] = useState(false);
  const problems = schoolDayProblems(days, periods);

  const setPeriod = (index: number, next: Partial<PeriodRow>) =>
    setPeriods((current) =>
      current.map((period, i) => (i === index ? { ...period, ...next } : period)),
    );

  function submit(confirm: boolean) {
    setShown(true);
    if (problems.length > 0) return;
    save.mutate(
      {
        days: [...days].sort((a, b) => a - b),
        periods: periods.map((period) => ({
          id: period.id ?? null,
          starts_at: period.starts_at,
          ends_at: period.ends_at,
          kind: period.kind,
          label: period.label.trim(),
        })),
        confirm,
      },
      {
        onSuccess: () => router.push("/timetable"),
        onError: (failure) => {
          if (failure instanceof ApiError && failure.code === "lessons_affected") setAffected(true);
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {shown && problems.length > 0 && (
        <Alert tone="danger" role="alert" title="Check the school day">
          <ul className="flex flex-col gap-1">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Alert>
      )}
      {save.isError &&
        !(save.error instanceof ApiError && save.error.code === "lessons_affected") && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
      {affected && (
        <Alert tone="warning" role="alert" title="Some lessons would be removed">
          <span className="flex flex-col items-start gap-3">
            {save.error?.message}
            <Button
              variant="danger"
              size="sm"
              loading={save.isPending}
              loadingText="Saving…"
              onClick={() => submit(true)}
            >
              Save and remove those lessons
            </Button>
          </span>
        </Alert>
      )}
      <Section id="days-heading" title="School days" description="The days lessons can go on.">
        <FieldSet legend="Days">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {DAY_NAMES.map((name, index) => (
              <Checkbox
                key={name}
                checked={days.includes(index)}
                onChange={(event) =>
                  setDays((current) =>
                    event.target.checked
                      ? [...current, index]
                      : current.filter((day) => day !== index),
                  )
                }
                label={name}
              />
            ))}
          </div>
        </FieldSet>
      </Section>
      <Section
        id="periods-heading"
        title="Periods"
        description="In order through the day. Breaks and lunch show across the whole week."
      >
        <div className="flex flex-col gap-3">
          <div className="relative -mx-2 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-separate border-spacing-2 font-sans">
              <caption className="sr-only">Periods of the school day</caption>
              <thead>
                <tr className="text-left text-micro tracking-[0.08em] text-muted uppercase">
                  <th scope="col" className="font-bold">
                    Starts
                  </th>
                  <th scope="col" className="font-bold">
                    Ends
                  </th>
                  <th scope="col" className="font-bold">
                    Type
                  </th>
                  <th scope="col" className="font-bold">
                    Label
                  </th>
                  <th scope="col">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {periods.map((period, index) => {
                  const name = `period ${index + 1}`;
                  return (
                    <tr key={period.id ?? `new-${index}`}>
                      <td>
                        <label
                          htmlFor={`period-${index}-start`}
                          className="sr-only"
                        >{`Start of ${name}`}</label>
                        <Input
                          id={`period-${index}-start`}
                          type="time"
                          value={period.starts_at}
                          onChange={(event) => setPeriod(index, { starts_at: event.target.value })}
                        />
                      </td>
                      <td>
                        <label
                          htmlFor={`period-${index}-end`}
                          className="sr-only"
                        >{`End of ${name}`}</label>
                        <Input
                          id={`period-${index}-end`}
                          type="time"
                          value={period.ends_at}
                          onChange={(event) => setPeriod(index, { ends_at: event.target.value })}
                        />
                      </td>
                      <td>
                        <label
                          htmlFor={`period-${index}-kind`}
                          className="sr-only"
                        >{`Type of ${name}`}</label>
                        <NativeSelect
                          id={`period-${index}-kind`}
                          value={period.kind}
                          onChange={(event) => setPeriod(index, { kind: event.target.value })}
                        >
                          {data.kinds.map((kind) => (
                            <option key={kind.key} value={kind.key}>
                              {kind.label}
                            </option>
                          ))}
                        </NativeSelect>
                      </td>
                      <td>
                        <label
                          htmlFor={`period-${index}-label`}
                          className="sr-only"
                        >{`Label of ${name}`}</label>
                        <Input
                          id={`period-${index}-label`}
                          maxLength={30}
                          placeholder={
                            period.kind === "lesson" ? "Optional" : "Like Break or Lunch"
                          }
                          value={period.label}
                          onChange={(event) => setPeriod(index, { label: event.target.value })}
                        />
                      </td>
                      <td className="text-right">
                        {periods.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-danger"
                            aria-label={`Remove ${name}`}
                            onClick={() =>
                              setPeriods((current) => current.filter((_, i) => i !== index))
                            }
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {periods.length < 20 && (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => setPeriods((current) => [...current, nextPeriod(current)])}
            >
              <Plus aria-hidden="true" /> Add period
            </Button>
          )}
          <p className="font-sans text-caption text-muted">
            Removing a day or a lesson period, or turning one into a break, takes its lessons off
            every timetable.
          </p>
        </div>
      </Section>
      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success sm:mr-auto">
          <Link href="/timetable">Cancel</Link>
        </Button>
        <Button
          loading={save.isPending && !affected}
          loadingText="Saving…"
          onClick={() => submit(false)}
        >
          <Check aria-hidden="true" /> Save school day
        </Button>
      </div>
    </div>
  );
}

function SchoolDayLoader() {
  const day = useSchoolDay();
  if (day.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (day.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the school day">
        {day.error.message}
      </Alert>
    );
  }
  return <SchoolDayForm data={day.data} />;
}

/** The school day: days and periods every timetable uses (backend apps/timetable). */
export function SchoolDayPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Timetable / School day"
        title="School day"
        description="The days and periods every class’s timetable is built on."
      />
      <RequiresAccess module="timetable" action="edit">
        <SchoolDayLoader />
      </RequiresAccess>
    </>
  );
}
