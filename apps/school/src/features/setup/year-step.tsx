"use client";

import { ApiError } from "@repo/api";
import { Button } from "@repo/ui/button";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { useSaveYear, useYearStep, type YearStep as YearStepData } from "./api";
import { StepCard, StepError, StepFrame, StepLoading } from "./setup-shell";
import { SaveProblem, StepActions, useStepSave } from "./step-actions";
import {
  breakText,
  emptyTerm,
  MAX_TERMS,
  suggestYear,
  validateYear,
  withoutTerm,
  yearInput,
  type TermValues,
  type YearErrors,
  type YearValues,
} from "./year-form";

const TITLE = "Academic year & grading";

function valuesFrom(data: YearStepData, today: Date): YearValues {
  const suggested = suggestYear(today);
  const preset = data.grading?.template || data.suggested_preset || suggested.preset;
  const chosen = data.presets.find((item) => item.template === preset);
  const weights = data.grading ?? chosen;
  return {
    name: data.year?.name ?? suggested.name,
    starts_on: data.year?.starts_on ?? suggested.starts_on,
    ends_on: data.year?.ends_on ?? suggested.ends_on,
    terms: data.year
      ? data.year.terms.map((term) => ({
          name: term.name,
          starts_on: term.starts_on,
          ends_on: term.ends_on,
          break_starts_on: term.break_starts_on ?? "",
          break_ends_on: term.break_ends_on ?? "",
        }))
      : suggested.terms,
    preset,
    class_score_weight: weights?.class_score_weight ?? suggested.class_score_weight,
    exam_weight: weights?.exam_weight ?? suggested.exam_weight,
  };
}

/** The API's errors for the year (the same keys as validateYear: "terms.0.starts_on"…). */
export function errorsFromApi(failure: ApiError): YearErrors {
  const found: YearErrors = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const message = messages[0];
    if (!message) continue;
    const field = key.replace(/^year\./, "");
    if (/^grading\./.test(field)) found.weights = message;
    else if (/^terms\.\d+\.break_/.test(field))
      found[field.replace(/break_.*$/, "break")] = message;
    else found[field] = message;
  }
  return found;
}

export function TermFields({
  term,
  index,
  errors,
  canRemove,
  onChange,
  onRemove,
}: {
  term: TermValues;
  index: number;
  errors: YearErrors;
  canRemove: boolean;
  onChange: (term: TermValues) => void;
  onRemove: () => void;
}) {
  const key = `terms.${index}`;
  const label = term.name.trim() || `Term ${index + 1}`;
  const date = (field: keyof TermValues, text: string, error?: string) => (
    <Field label={text} error={error}>
      {(control) => (
        <Input
          {...control}
          type="date"
          value={term[field]}
          onChange={(event) => onChange({ ...term, [field]: event.target.value })}
        />
      )}
    </Field>
  );
  return (
    <FieldSet
      legend={label}
      error={errors[`${key}.break`]}
      className="rounded-xl border border-line p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))_auto] xl:items-end">
        <Field label="Name" error={errors[`${key}.name`]}>
          {(control) => (
            <Input
              {...control}
              value={term.name}
              onChange={(event) => onChange({ ...term, name: event.target.value })}
            />
          )}
        </Field>
        {date("starts_on", "Starts", errors[`${key}.starts_on`])}
        {date("ends_on", "Ends", errors[`${key}.ends_on`])}
        {date("break_starts_on", "Mid-term break from")}
        {date("break_ends_on", "Mid-term break to")}
        <div className="flex items-end">
          {canRemove && (
            <Button
              variant="ghost"
              size="icon"
              className="text-danger"
              aria-label={`Remove ${label}`}
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <p className="mt-3 font-sans text-caption text-muted">
        {`Mid-term break: ${breakText(term)}`}
      </p>
    </FieldSet>
  );
}

function YearForm({ data }: { data: YearStepData }) {
  const save = useSaveYear();
  const [values, setValues] = useState(() => valuesFrom(data, new Date()));
  const [errors, setErrors] = useState<YearErrors>({});

  const preset = data.presets.find((item) => item.template === values.preset);
  const bands =
    data.grading && data.grading.template === values.preset
      ? data.grading.bands
      : (preset?.bands ?? []);

  const set = <K extends keyof YearValues>(field: K, value: YearValues[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  function choosePreset(template: string) {
    const chosen = data.presets.find((item) => item.template === template);
    setValues((current) => ({
      ...current,
      preset: template,
      class_score_weight: chosen?.class_score_weight ?? current.class_score_weight,
      exam_weight: chosen?.exam_weight ?? current.exam_weight,
    }));
  }

  function setWeight(field: "class_score_weight" | "exam_weight", text: string) {
    const value = Math.max(0, Math.min(100, Math.round(Number(text) || 0)));
    setValues((current) =>
      field === "class_score_weight"
        ? { ...current, class_score_weight: value, exam_weight: 100 - value }
        : { ...current, exam_weight: value, class_score_weight: 100 - value },
    );
  }

  const step = useStepSave("academic_year", async (kind) => {
    const found = validateYear(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return false;
    try {
      await save.mutateAsync({ ...yearInput(values), draft: kind === "draft" });
      return true;
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields = errorsFromApi(failure);
        if (Object.keys(fields).length > 0) {
          setErrors(fields);
          return false;
        }
      }
      throw failure;
    }
  });

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <StepFrame
      step="academic_year"
      title={TITLE}
      lead="Set the year your school is in now, its terms and how students are graded. You can add the next year later."
      footer={<StepActions step="academic_year" save={step} />}
    >
      <SaveProblem
        problem={step.problem ?? (hasErrors ? "Check the highlighted dates and weights." : null)}
      />

      <StepCard id="year-heading" title="Academic year">
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Year" required error={errors.name} hint="For example 2026/2027">
            {(control) => (
              <Input
                {...control}
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
              />
            )}
          </Field>
          <Field label="Starts" required error={errors.starts_on}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.starts_on}
                onChange={(event) => set("starts_on", event.target.value)}
              />
            )}
          </Field>
          <Field label="Ends" required error={errors.ends_on}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.ends_on}
                onChange={(event) => set("ends_on", event.target.value)}
              />
            )}
          </Field>
        </div>
      </StepCard>

      <StepCard
        id="terms-heading"
        title="Terms"
        lead="Most Ghanaian schools have three terms. Mid-term breaks are optional."
        action={
          values.terms.length < MAX_TERMS && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => set("terms", [...values.terms, emptyTerm(values.terms.length)])}
            >
              <Plus aria-hidden="true" /> Add a term
            </Button>
          )
        }
      >
        {errors.terms && (
          <p className="font-sans text-caption font-semibold text-danger">{errors.terms}</p>
        )}
        <div className="flex flex-col gap-4">
          {values.terms.map((term, index) => (
            <TermFields
              // Terms have no id until saved; their place in the year is who they are.
              key={index}
              term={term}
              index={index}
              errors={errors}
              canRemove={values.terms.length > 1}
              onChange={(changed) =>
                set(
                  "terms",
                  values.terms.map((item, i) => (i === index ? changed : item)),
                )
              }
              onRemove={() => set("terms", withoutTerm(values.terms, index))}
            />
          ))}
        </div>
      </StepCard>

      <StepCard
        id="grading-heading"
        title="Grading"
        lead="Report cards combine class work (continuous assessment) and the end-of-term exam."
      >
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Grading scale" hint="You can add more scales later in Academic setup">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.preset}
                onChange={(event) => choosePreset(event.target.value)}
              >
                {data.presets.map((item) => (
                  <option key={item.template} value={item.template}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Class score (%)" error={errors.weights}>
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={values.class_score_weight}
                onChange={(event) => setWeight("class_score_weight", event.target.value)}
              />
            )}
          </Field>
          <Field label="Exam (%)">
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={values.exam_weight}
                onChange={(event) => setWeight("exam_weight", event.target.value)}
              />
            )}
          </Field>
        </div>
        {bands.length > 0 && (
          <div className="relative overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[32rem] font-sans text-body-sm">
              <caption className="sr-only">{`Grades in ${preset?.name ?? "this scale"}`}</caption>
              <thead className="bg-surface-subtle text-left text-label text-ink-soft">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Grade
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Marks
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Meaning
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Remark
                  </th>
                </tr>
              </thead>
              <tbody>
                {bands.map((band) => (
                  <tr key={band.grade} className="border-t border-line">
                    <th scope="row" className="px-4 py-3 text-left font-bold text-ink">
                      {band.grade}
                    </th>
                    <td className="px-4 py-3 text-ink-soft tabular-nums">{`${band.low} – ${band.high}`}</td>
                    <td className="px-4 py-3 text-ink-soft">{band.interpretation}</td>
                    <td className="px-4 py-3 text-ink-soft">{band.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </StepCard>
    </StepFrame>
  );
}

/** Step 2 (03/04): the current academic year, its terms and the grading scale. */
export function YearStep() {
  const year = useYearStep();
  if (year.isPending) return <StepLoading step="academic_year" title={TITLE} />;
  if (year.isError) {
    return (
      <StepError
        step="academic_year"
        title={TITLE}
        message={year.error.message}
        onRetry={() => void year.refetch()}
      />
    );
  }
  return <YearForm data={year.data} />;
}
