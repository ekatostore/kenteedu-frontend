"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { StudentPicker } from "@/features/guardians/student-picker";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import { useDisciplineOptions, useRecordIncident, type DisciplineOptions } from "./api";
import {
  emptyIncident,
  incidentBody,
  validateIncident,
  type IncidentErrors,
  type IncidentValues,
} from "./discipline";
import { IncidentFields } from "./incident-form";

const FIELDS = [
  "students",
  "incident_type",
  "occurred_on",
  "description",
  "suspended_from",
  "suspended_until",
] as const;

function RecordForm({ options }: { options: DisciplineOptions }) {
  const router = useRouter();
  const params = useSearchParams();
  const save = useRecordIncident();
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [values, setValues] = useState<IncidentValues>(() => {
    const start = emptyIncident(today);
    const id = params.get("student");
    return id
      ? { ...start, students: [{ id, name: params.get("name") ?? "", detail: "" }] }
      : start;
  });
  const [errors, setErrors] = useState<IncidentErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const set = (next: Partial<IncidentValues>) => setValues((current) => ({ ...current, ...next }));

  return (
    <form
      noValidate
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validateIncident(values, today);
        setErrors(found);
        setProblem(null);
        if (Object.keys(found).length > 0) return;
        save.mutate(
          {
            ...incidentBody(values, { manages: options.manages }),
            students: values.students.map((student) => student.id),
          },
          {
            onSuccess: ({ results }) => {
              const first = results[0];
              if (results.length === 1 && first) router.push(`/discipline/${first.id}?saved=1`);
              else router.push(`/discipline?recorded=${results.length}`);
            },
            onError: (failure) => {
              if (!(failure instanceof ApiError)) {
                setProblem(FALLBACK_ERROR);
                return;
              }
              const fields: IncidentErrors = {};
              for (const key of FIELDS) {
                const message = failure.fieldErrors[key]?.[0];
                if (message) fields[key] = message;
              }
              setErrors(fields);
              setProblem(failure.message || FALLBACK_ERROR);
            },
          },
        );
      }}
    >
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <StudentPicker
          idPrefix="incident-students"
          label="Students involved"
          picked={values.students}
          error={errors.students}
          onChange={(students) => set({ students })}
        />
        {values.students.length > 1 && (
          <p className="mt-2 font-sans text-body-sm text-ink-soft">
            {`One record each for ${values.students.length} students, with the same details.`}
          </p>
        )}
      </section>
      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <IncidentFields
          options={options}
          values={values}
          errors={errors}
          today={today}
          onChange={set}
        />
      </section>
      <div className="flex flex-wrap justify-end gap-3">
        <Button asChild variant="ghost">
          <Link href="/discipline">Cancel</Link>
        </Button>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          Save record
        </Button>
      </div>
    </form>
  );
}

/** Record an incident (/discipline/new?student=<id>&name=<name>). */
export function NewIncidentPage() {
  const options = useDisciplineOptions();
  return (
    <>
      <PageHeader
        eyebrow="Operations / Discipline"
        title="Record an incident"
        description="One student, or several involved in the same incident."
      />
      <RequiresAccess module="discipline" action="create">
        <div className="flex flex-col gap-5">
          <Link
            href="/discipline"
            className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> All records
          </Link>
          {options.isPending ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : options.isError ? (
            <Alert tone="danger" role="alert">
              {options.error.message}
            </Alert>
          ) : (
            <RecordForm options={options.data} />
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
