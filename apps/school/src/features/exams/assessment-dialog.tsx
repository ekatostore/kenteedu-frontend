"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Check } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useSubjects } from "@/features/subjects/api";
import { FALLBACK_ERROR } from "@/lib/api";

import { useSaveAssessment, type Assessment, type ExamOptions } from "./api";
import {
  assessmentBody,
  assessmentValuesFrom,
  componentLabel,
  validateAssessment,
  type AssessmentErrors,
  type AssessmentValues,
} from "./exams";

function ClassPicker({
  options,
  values,
  error,
  onChange,
}: {
  options: ExamOptions;
  values: AssessmentValues;
  error?: string;
  onChange: (next: Partial<AssessmentValues>) => void;
}) {
  const whole = options.whole_school;

  if (whole) {
    const toggle = (ids: string[], on: boolean) =>
      onChange({
        levels: on
          ? [...new Set([...values.levels, ...ids])]
          : values.levels.filter((id) => !ids.includes(id)),
        classes: [],
      });
    return (
      <FieldSet legend="Classes" error={error} hint="Every class at the levels you tick.">
        <div className="flex flex-col gap-3">
          {options.groups.map((group) => {
            const ids = group.levels.map((level) => level.id);
            const all = ids.length > 0 && ids.every((id) => values.levels.includes(id));
            return (
              <div key={group.key} className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Checkbox
                  checked={all}
                  onChange={(event) => toggle(ids, event.target.checked)}
                  label={group.label}
                />
                {group.levels.length > 1 &&
                  group.levels.map((level) => (
                    <Checkbox
                      key={level.id}
                      checked={values.levels.includes(level.id)}
                      onChange={(event) => toggle([level.id], event.target.checked)}
                      label={level.name}
                    />
                  ))}
              </div>
            );
          })}
          {values.classes.length > 0 && values.levels.length === 0 && (
            <p className="font-sans text-caption text-muted">
              {`Set for ${values.classes.length} ${values.classes.length === 1 ? "class" : "classes"}. Tick levels to change them.`}
            </p>
          )}
        </div>
      </FieldSet>
    );
  }

  // A subject teacher: the classes they teach the chosen subject to.
  const taught = options.teaching.find((item) => item.subject.id === values.subject);
  return (
    <FieldSet
      legend="Classes"
      error={error}
      hint={taught ? `The classes you teach ${taught.subject.name}.` : "Choose the subject first."}
    >
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {(taught?.classes ?? []).map((item) => (
          <Checkbox
            key={item.id}
            checked={values.classes.includes(item.id)}
            onChange={(event) =>
              onChange({
                classes: event.target.checked
                  ? [...values.classes, item.id]
                  : values.classes.filter((id) => id !== item.id),
              })
            }
            label={item.name}
          />
        ))}
      </div>
    </FieldSet>
  );
}

function AssessmentForm({
  assessment,
  options,
  weights,
  onDone,
}: {
  assessment: Assessment | null;
  options: ExamOptions;
  weights: { class: number; exam: number } | null;
  onDone: (message: string) => void;
}) {
  const { can } = useSession();
  const save = useSaveAssessment();
  const teacher = !options.whole_school;
  const subjects = useSubjects(can("subjects") && !teacher);
  const subjectList = subjects.data?.results;
  const [values, setValues] = useState(() => assessmentValuesFrom(assessment, options.term.id));
  const [errors, setErrors] = useState<AssessmentErrors>({});
  const set = (next: Partial<AssessmentValues>) =>
    setValues((current) => ({ ...current, ...next }));

  function submit(status: "draft" | "open") {
    const found = validateAssessment(values, options.term, { needsSubject: teacher });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: assessment?.id, ...assessmentBody(values, status, assessment !== null) },
      {
        onSuccess: (saved) =>
          onDone(
            assessment
              ? `${saved.name} is saved.`
              : status === "draft"
                ? `${saved.name} is saved as a draft.`
                : `${saved.name} is in the gradebooks.`,
          ),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: AssessmentErrors = {};
          for (const key of [
            "name",
            "max_score",
            "weight",
            "starts_on",
            "ends_on",
            "subject",
            "classes",
          ] as const) {
            const message = failure.fieldErrors[key]?.[0];
            if (message) fields[key] = message;
          }
          setErrors(fields);
        },
      },
    );
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit("open");
      }}
    >
      <DialogBody>
        {teacher && options.teaching.length === 0 && (
          <Alert tone="info" title="You don’t teach a subject yet">
            You can set class work once an admin makes you the subject teacher of a class (Classes →
            a class → Subjects).
          </Alert>
        )}
        {teacher && (
          <p className="font-sans text-body-sm text-ink-soft">
            Set class tests, assignments, projects, homework and quizzes for the subjects you teach.
            End-of-term exams are set by the exams office.
          </p>
        )}
        {save.isError && Object.keys(errors).length === 0 && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="assessment-name"
            label="Assessment name"
            required
            error={errors.name}
            className="sm:col-span-2"
          >
            {(control) => (
              <Input
                {...control}
                maxLength={80}
                value={values.name}
                onChange={(event) => set({ name: event.target.value })}
              />
            )}
          </Field>
          <Field id="assessment-kind" label="Type">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.kind}
                onChange={(event) =>
                  set({
                    kind: event.target.value,
                    component: event.target.value === "exam" ? "exam" : values.component,
                  })
                }
              >
                {options.kinds.map((kind) => (
                  <option key={kind.key} value={kind.key}>
                    {kind.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {!assessment && (
            <Field id="assessment-term" label="Term">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.term}
                  onChange={(event) => set({ term: event.target.value })}
                >
                  {options.terms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field id="assessment-component" label="Counts toward">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.component}
                onChange={(event) => set({ component: event.target.value })}
              >
                {options.components.map((component) => (
                  <option key={component.key} value={component.key}>
                    {componentLabel(component, weights)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field id="assessment-max" label="Maximum score" required error={errors.max_score}>
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                value={values.max_score}
                onChange={(event) => set({ max_score: event.target.value })}
              />
            )}
          </Field>
          {values.component !== "none" && (
            <Field
              id="assessment-weight"
              label="Weight within its part (%)"
              optional
              error={errors.weight}
              hint="Leave empty to share the part equally with the others."
            >
              {(control) => (
                <Input
                  {...control}
                  inputMode="decimal"
                  value={values.weight}
                  onChange={(event) => set({ weight: event.target.value })}
                />
              )}
            </Field>
          )}
          {teacher && (
            <Field
              id="assessment-subject"
              label="Subject"
              required
              error={errors.subject}
              hint="The subjects you teach."
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.subject}
                  onChange={(event) => {
                    const next = options.teaching.find(
                      (item) => item.subject.id === event.target.value,
                    );
                    const allowed = new Set(next?.classes.map((item) => item.id));
                    set({
                      subject: event.target.value,
                      classes: values.classes.filter((id) => allowed.has(id)),
                    });
                  }}
                >
                  <option value="">Choose a subject</option>
                  {options.teaching.map((item) => (
                    <option key={item.subject.id} value={item.subject.id}>
                      {item.subject.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          {!teacher && subjectList && (
            <Field
              id="assessment-subject"
              label="Subject"
              hint="Leave as every subject for an exam taken in all of them."
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.subject}
                  onChange={(event) => set({ subject: event.target.value })}
                >
                  <option value="">Every subject</option>
                  {subjectList.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field id="assessment-start" label="Date" optional error={errors.starts_on}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.starts_on}
                onChange={(event) => set({ starts_on: event.target.value })}
              />
            )}
          </Field>
          <Field
            id="assessment-end"
            label="Last day"
            optional
            error={errors.ends_on}
            hint="For an exam over several days."
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.ends_on}
                onChange={(event) => set({ ends_on: event.target.value })}
              />
            )}
          </Field>
        </div>
        <ClassPicker options={options} values={values} error={errors.classes} onChange={set} />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        {!assessment && (
          <Button
            variant="outline"
            loading={save.isPending && save.variables?.status === "draft"}
            loadingText="Saving…"
            onClick={() => submit("draft")}
          >
            Save as draft
          </Button>
        )}
        <Button
          type="submit"
          loading={save.isPending && save.variables?.status !== "draft"}
          loadingText="Saving…"
        >
          <Check aria-hidden="true" /> {assessment ? "Save assessment" : "Create assessment"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AssessmentDialog({
  target,
  options,
  weights,
  onOpenChange,
  onDone,
}: {
  target: { assessment: Assessment | null } | null;
  options: ExamOptions | undefined;
  weights: { class: number; exam: number } | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={target?.assessment ? `Edit ${target.assessment.name}` : "New assessment"}
        description="Open assessments show as columns in the gradebooks of the classes chosen."
      >
        {target && options && (
          <AssessmentForm
            key={target.assessment?.id ?? "new"}
            assessment={target.assessment}
            options={options}
            weights={weights}
            onDone={(message) => {
              onDone(message);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
