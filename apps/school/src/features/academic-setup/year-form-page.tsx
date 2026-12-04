"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { Section } from "@/features/profile/security-cards";
import type { AcademicYear } from "@/features/setup/api";
import {
  emptyTerm,
  MAX_TERMS,
  validateYear,
  withoutTerm,
  type YearErrors,
  type YearValues,
} from "@/features/setup/year-form";
import { errorsFromApi, TermFields } from "@/features/setup/year-step";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { count } from "@/lib/format";

import {
  isEditable,
  newYearValues,
  termDates,
  YEAR_BADGE,
  yearBody,
  yearDates,
  yearValuesFrom,
} from "./academic";
import { useSaveYear, useYears } from "./api";

function YearForm({ year, years }: { year: AcademicYear | null; years: AcademicYear[] }) {
  const router = useRouter();
  const save = useSaveYear();
  const [values, setValues] = useState<YearValues>(() =>
    year ? yearValuesFrom(year) : newYearValues(years, new Date()),
  );
  const [errors, setErrors] = useState<YearErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const hasCurrent = years.some((item) => item.status === "current" && item.id !== year?.id);

  const set = (field: "name" | "starts_on" | "ends_on", value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit() {
    const found = validateYear(values);
    delete found.weights;
    setErrors(found);
    setProblem(Object.keys(found).length > 0 ? "Check the highlighted fields." : null);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: year?.id, ...yearBody(values) },
      {
        onSuccess: () => router.push("/academic-setup"),
        onError: (failure) => {
          if (failure instanceof ApiError) {
            const fields = errorsFromApi(failure);
            setErrors(fields);
            setProblem(
              Object.keys(fields).length > 0
                ? "Check the highlighted fields."
                : failure.message || FALLBACK_ERROR,
            );
          } else {
            setProblem(FALLBACK_ERROR);
          }
        },
      },
    );
  }

  const date = (field: "starts_on" | "ends_on", label: string) => (
    <Field label={label} required error={errors[field]}>
      {(control) => (
        <Input
          {...control}
          type="date"
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert tone="danger" role="alert" title="That didn’t save">
          {problem}
        </Alert>
      )}
      {!year && hasCurrent && (
        <Alert tone="info">
          The new year is saved as a draft. It becomes the current year when you close the last term
          of this one.
        </Alert>
      )}
      {year?.status === "current" && (
        <Alert tone="info">
          Registers and results are filed under each term, so Term 1 stays Term 1 when you change
          its dates. Take care removing a term that already has registers or results.
        </Alert>
      )}
      <Section
        id="year-heading"
        title="The year"
        description="Write it as two years in a row, like 2027/2028."
      >
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Academic year" required error={errors.name}>
            {(control) => (
              <Input
                {...control}
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
              />
            )}
          </Field>
          {date("starts_on", "Starts")}
          {date("ends_on", "Ends")}
        </div>
      </Section>
      <Section
        id="terms-heading"
        title="Terms"
        description="In order, inside the year, with an optional mid-term break."
      >
        <div className="flex flex-col gap-4">
          {errors.terms && (
            <Alert tone="danger" role="alert">
              {errors.terms}
            </Alert>
          )}
          {values.terms.map((term, index) => (
            <TermFields
              key={index}
              term={term}
              index={index}
              errors={errors}
              canRemove={values.terms.length > 1}
              onChange={(next) =>
                setValues((current) => ({
                  ...current,
                  terms: current.terms.map((item, i) => (i === index ? next : item)),
                }))
              }
              onRemove={() =>
                setValues((current) => ({ ...current, terms: withoutTerm(current.terms, index) }))
              }
            />
          ))}
          {values.terms.length < MAX_TERMS && (
            <Button
              variant="outline"
              className="self-start"
              onClick={() =>
                setValues((current) => ({
                  ...current,
                  terms: [...current.terms, emptyTerm(current.terms.length)],
                }))
              }
            >
              <Plus aria-hidden="true" /> Add term
            </Button>
          )}
        </div>
      </Section>
      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success sm:mr-auto">
          <Link href="/academic-setup">Cancel</Link>
        </Button>
        <Button loading={save.isPending} loadingText="Saving…" onClick={submit}>
          <Check aria-hidden="true" /> {year ? "Save changes" : "Create academic year"}
        </Button>
      </div>
    </div>
  );
}

function ReadOnlyYear({ year }: { year: AcademicYear }) {
  const badge = YEAR_BADGE[year.status] ?? { tone: "neutral" as const, label: year.status_label };
  return (
    <div className="flex flex-col gap-6">
      <Alert tone="info">
        Past years stay read-only, so transcripts and reports keep what was recorded.
      </Alert>
      <section
        aria-labelledby="past-year"
        className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="past-year" className="font-display text-title text-ink">
            {year.name}
          </h2>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
        <p className="mt-1 font-sans text-body-sm text-muted">{`${yearDates(year)} · ${count(year.students)} students`}</p>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {year.terms.map((term) => (
            <li key={term.id} className="rounded-xl bg-surface-sunken px-4 py-3 font-sans">
              <p className="text-body font-bold text-ink">{term.name}</p>
              <p className="text-body-sm text-ink-soft">{termDates(term)}</p>
            </li>
          ))}
        </ul>
      </section>
      <Button asChild variant="outline" className="self-start">
        <Link href="/academic-setup">Back to academic setup</Link>
      </Button>
    </div>
  );
}

function YearLoader({ id }: { id: string | null }) {
  const { can } = useSession();
  const years = useYears();
  if (years.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (years.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the academic years">
        {years.error.message}
      </Alert>
    );
  }
  if (id === null) return <YearForm year={null} years={years.data} />;
  const year = years.data.find((item) => item.id === id);
  if (!year) {
    return (
      <Alert tone="danger" role="alert" title="That year doesn’t exist">
        <Link href="/academic-setup" className="font-bold underline">
          Back to academic setup
        </Link>
      </Alert>
    );
  }
  if (!isEditable(year) || !can("academic_setup", "edit")) return <ReadOnlyYear year={year} />;
  return <YearForm year={year} years={years.data} />;
}

/** New academic year, or one year's dates and terms (06/01 → Manage). */
export function YearFormPage({ id }: { id: string | null }) {
  return (
    <>
      <PageHeader
        eyebrow="Administration / Academic setup / Years"
        title={id ? "Academic year" : "New academic year"}
        description={
          id
            ? "Its dates and terms."
            : "Its dates and terms. Grading scales are shared by every year."
        }
      />
      <RequiresAccess module="academic_setup" action={id ? "view" : "edit"}>
        <YearLoader id={id} />
      </RequiresAccess>
    </>
  );
}
