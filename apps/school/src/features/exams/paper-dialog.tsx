"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useSubjects, useTeacherOptions } from "@/features/subjects/api";
import { FALLBACK_ERROR } from "@/lib/api";

import { useDeletePaper, useSavePaper, type ExamOptions, type Paper } from "./api";
import {
  paperBody,
  paperValuesFrom,
  validatePaper,
  type PaperErrors,
  type PaperValues,
} from "./exams";

const FIELDS: (keyof PaperValues)[] = [
  "subject",
  "levels",
  "date",
  "starts_at",
  "ends_at",
  "venue",
  "invigilators",
];

function errorsFrom(failure: unknown): PaperErrors {
  if (!(failure instanceof ApiError)) return {};
  const found: PaperErrors = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const field = FIELDS.find((item) => key === item || key.startsWith(`${item}.`));
    if (field && messages[0] && !found[field]) found[field] = messages[0];
  }
  return found;
}

function toggle(list: string[], ids: string[], on: boolean) {
  const rest = list.filter((id) => !ids.includes(id));
  return on ? [...rest, ...ids] : rest;
}

function PaperForm({
  paper,
  assessment,
  options,
  start,
  onDone,
}: {
  paper: Paper | null;
  assessment: string;
  options: ExamOptions;
  start: string;
  onDone: (message: string) => void;
}) {
  const { can } = useSession();
  const subjects = useSubjects(can("subjects"));
  const staff = useTeacherOptions(can("subjects"));
  const save = useSavePaper(assessment);
  const remove = useDeletePaper();
  const [values, setValues] = useState(() => paperValuesFrom(paper, start));
  const [errors, setErrors] = useState<PaperErrors>({});
  const [filter, setFilter] = useState("");
  const [confirming, setConfirming] = useState(false);
  const set = (next: Partial<PaperValues>) => setValues((current) => ({ ...current, ...next }));
  const subjectList = subjects.data?.results ?? (paper ? [paper.subject] : []);
  const people = (staff.data ?? []).filter((person) =>
    person.full_name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const term = options.term;

  function submit() {
    const found = validatePaper(values, term);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: paper?.id, body: paperBody(values) },
      {
        onSuccess: (result) => {
          const name = result.paper.subject.name;
          const clash =
            result.clashes.length > 0 ? ` Check the clashes: ${result.clashes.length} found.` : "";
          onDone(`${name} paper ${paper ? "saved" : "added"}.${clash}`);
        },
        onError: (failure) => setErrors(errorsFrom(failure)),
      },
    );
  }

  const fieldErrors = Object.keys(errors).length > 0;
  return (
    <>
      <DialogBody>
        <form
          id="paper-form"
          className="flex flex-col gap-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {save.isError && !fieldErrors && (
            <Alert tone="danger" role="alert">
              {save.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {remove.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <Field id="paper-subject" label="Subject" required error={errors.subject}>
            {(props) => (
              <NativeSelect
                {...props}
                value={values.subject}
                onChange={(event) => set({ subject: event.target.value })}
              >
                <option value="">Choose a subject</option>
                {subjectList.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <FieldSet legend="Who sits it" error={errors.levels}>
            <div className="flex flex-col gap-4">
              {options.groups.map((group) => {
                const ids = group.levels.map((level) => level.id);
                const all = ids.length > 0 && ids.every((id) => values.levels.includes(id));
                return (
                  <div key={group.key} className="flex flex-col gap-2">
                    <Checkbox
                      checked={all}
                      onChange={(event) =>
                        set({ levels: toggle(values.levels, ids, event.target.checked) })
                      }
                      label={group.label}
                    />
                    <div className="flex flex-wrap gap-x-5 gap-y-2 ps-7">
                      {group.levels.map((level) => (
                        <Checkbox
                          key={level.id}
                          checked={values.levels.includes(level.id)}
                          onChange={(event) =>
                            set({ levels: toggle(values.levels, [level.id], event.target.checked) })
                          }
                          label={level.name}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </FieldSet>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="paper-date" label="Date" required error={errors.date}>
              {(props) => (
                <Input
                  {...props}
                  type="date"
                  min={term.starts_on}
                  max={term.ends_on}
                  value={values.date}
                  onChange={(event) => set({ date: event.target.value })}
                />
              )}
            </Field>
            <Field id="paper-start" label="Starts" required error={errors.starts_at}>
              {(props) => (
                <Input
                  {...props}
                  type="time"
                  value={values.starts_at}
                  onChange={(event) => set({ starts_at: event.target.value })}
                />
              )}
            </Field>
            <Field id="paper-end" label="Ends" required error={errors.ends_at}>
              {(props) => (
                <Input
                  {...props}
                  type="time"
                  value={values.ends_at}
                  onChange={(event) => set({ ends_at: event.target.value })}
                />
              )}
            </Field>
          </div>
          <Field id="paper-venue" label="Venue" optional error={errors.venue} hint="e.g. Main Hall">
            {(props) => (
              <Input
                {...props}
                maxLength={60}
                value={values.venue}
                onChange={(event) => set({ venue: event.target.value })}
              />
            )}
          </Field>
          <FieldSet
            legend="Invigilators"
            hint="Optional. The clash check flags anyone invigilating two papers at once."
            error={errors.invigilators}
          >
            {staff.isError ? (
              <p className="font-sans text-body-sm text-muted">We couldn’t load the teachers.</p>
            ) : (
              <div className="flex flex-col gap-3">
                <div>
                  <label htmlFor="paper-staff-filter" className="sr-only">
                    Find a teacher
                  </label>
                  <Input
                    id="paper-staff-filter"
                    type="search"
                    placeholder="Find a teacher"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                  />
                </div>
                <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-lg border border-line p-3">
                  {people.length === 0 ? (
                    <p className="font-sans text-body-sm text-muted">
                      {staff.isPending ? "Loading…" : "Nobody matches."}
                    </p>
                  ) : (
                    people.map((person) => (
                      <Checkbox
                        key={person.id}
                        checked={values.invigilators.includes(person.id)}
                        onChange={(event) =>
                          set({
                            invigilators: toggle(
                              values.invigilators,
                              [person.id],
                              event.target.checked,
                            ),
                          })
                        }
                        label={person.full_name}
                        description={person.status === "on_leave" ? "On leave" : undefined}
                      />
                    ))
                  )}
                </div>
              </div>
            )}
          </FieldSet>
        </form>
      </DialogBody>
      <DialogFooter>
        {paper &&
          (confirming ? (
            <Button
              variant="danger"
              className="sm:me-auto"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() =>
                remove.mutate(paper.id, {
                  onSuccess: () => onDone(`${paper.subject.name} paper deleted.`),
                })
              }
            >
              Yes, delete this paper
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="text-danger-ink sm:me-auto"
              onClick={() => setConfirming(true)}
            >
              Delete paper
            </Button>
          ))}
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="paper-form" loading={save.isPending} loadingText="Saving…">
          {paper ? "Save paper" : "Add paper"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Add paper / change a paper (06/14). */
export function PaperDialog({
  target,
  assessment,
  options,
  start,
  onOpenChange,
  onDone,
}: {
  target: { paper: Paper | null } | null;
  assessment: string;
  options: ExamOptions | undefined;
  start: string;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={target?.paper ? `${target.paper.subject.name} paper` : "Add paper"}
        description="Papers at the same time are checked for a level or invigilator with two at once."
      >
        {target && options && (
          <PaperForm
            key={target.paper?.id ?? "new"}
            paper={target.paper}
            assessment={assessment}
            options={options}
            start={start}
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
