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
import { useState, type FormEvent } from "react";

import type { Department } from "@/features/academic-setup/api";
import type { Level } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { count } from "@/lib/format";

import { useApplySubjectTemplate, useDeleteSubject, useSaveSubject, type Subject } from "./api";
import {
  KINDS,
  subjectBody,
  subjectValuesFrom,
  suggestCode,
  validateSubject,
  type SubjectErrors,
  type SubjectValues,
} from "./subjects";

function LevelPicker({
  levels,
  chosen,
  onChange,
}: {
  levels: Level[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}) {
  const groups = new Map<string, { label: string; levels: Level[] }>();
  for (const level of [...levels].sort((a, b) => a.position - b.position)) {
    const group = groups.get(level.group) ?? {
      label: level.group_label || level.group,
      levels: [],
    };
    group.levels.push(level);
    groups.set(level.group, group);
  }
  return (
    <FieldSet
      legend="Taught in"
      hint="Every class at these levels gets the subject, with its teacher still to choose."
    >
      <div className="flex flex-col gap-4">
        {[...groups].map(([key, group]) => {
          const ids = group.levels.map((level) => level.id);
          const all = ids.every((id) => chosen.includes(id));
          return (
            <div key={key} className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <p className="font-sans text-label font-bold text-ink">{group.label}</p>
                <button
                  type="button"
                  className="font-sans text-caption font-bold text-success underline"
                  onClick={() =>
                    onChange(
                      all
                        ? chosen.filter((id) => !ids.includes(id))
                        : [...new Set([...chosen, ...ids])],
                    )
                  }
                >
                  {all ? `None of ${group.label}` : `All of ${group.label}`}
                </button>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {group.levels.map((level) => (
                  <Checkbox
                    key={level.id}
                    checked={chosen.includes(level.id)}
                    onChange={(event) =>
                      onChange(
                        event.target.checked
                          ? [...chosen, level.id]
                          : chosen.filter((id) => id !== level.id),
                      )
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
  );
}

function SubjectForm({
  subject,
  subjects,
  levels,
  departments,
  onDone,
}: {
  subject: Subject | null;
  subjects: Subject[];
  levels: Level[];
  departments: Department[] | null;
  onDone: (message: string) => void;
}) {
  const save = useSaveSubject();
  const [values, setValues] = useState<SubjectValues>(() => subjectValuesFrom(subject));
  const [codeTouched, setCodeTouched] = useState(subject !== null);
  const [errors, setErrors] = useState<SubjectErrors>({});
  const set = <K extends keyof SubjectValues>(field: K, value: SubjectValues[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateSubject(values, subjects, subject?.id ?? null);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: subject?.id, ...subjectBody(values) },
      {
        onSuccess: (saved) =>
          onDone(subject ? `${saved.name} is saved.` : `${saved.name} is added.`),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: SubjectErrors = {};
          for (const key of ["name", "code", "periods_per_week", "levels", "department"] as const) {
            const message = failure.fieldErrors[key]?.[0];
            if (message) fields[key] = message;
          }
          setErrors(fields);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {save.isError && Object.keys(errors).length === 0 && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="subject-name" label="Subject name" required error={errors.name}>
            {(control) => (
              <Input
                {...control}
                maxLength={80}
                value={values.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setValues((current) => ({
                    ...current,
                    name,
                    code: codeTouched ? current.code : suggestCode(name),
                  }));
                }}
              />
            )}
          </Field>
          <Field id="subject-code" label="Code" required error={errors.code}>
            {(control) => (
              <Input
                {...control}
                maxLength={10}
                value={values.code}
                onChange={(event) => {
                  setCodeTouched(true);
                  set("code", event.target.value.toUpperCase());
                }}
              />
            )}
          </Field>
          {departments && (
            <Field id="subject-department" label="Department" optional>
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.department}
                  onChange={(event) => set("department", event.target.value)}
                >
                  <option value="">None</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field id="subject-kind" label="Type">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.kind}
                onChange={(event) => set("kind", event.target.value)}
              >
                {KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="subject-periods"
            label="Periods per week"
            error={errors.periods_per_week}
            hint="The starting number for each class; it can differ per class."
          >
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.periods_per_week}
                onChange={(event) => set("periods_per_week", event.target.value)}
              />
            )}
          </Field>
        </div>
        {levels.length > 0 && (
          <LevelPicker
            levels={levels}
            chosen={values.levels}
            onChange={(ids) => set("levels", ids)}
          />
        )}
        {subject && subject.levels.some((level) => !values.levels.includes(level.id)) && (
          <Alert tone="warning">
            Classes at the levels you untick lose this subject and its teachers.
          </Alert>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          <Check aria-hidden="true" /> Save subject
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SubjectDialog({
  target,
  subjects,
  levels,
  departments,
  onOpenChange,
  onDone,
}: {
  target: { subject: Subject | null } | null;
  subjects: Subject[];
  levels: Level[];
  departments: Department[] | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={target?.subject ? `Edit ${target.subject.name}` : "Add subject"}
      >
        {target && (
          <SubjectForm
            key={target.subject?.id ?? "new"}
            subject={target.subject}
            subjects={subjects}
            levels={levels}
            departments={departments}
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

export function DeleteSubjectDialog({
  subject,
  onOpenChange,
  onDone,
}: {
  subject: Subject | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const remove = useDeleteSubject();
  return (
    <Dialog
      open={subject !== null}
      onOpenChange={(open) => {
        if (!open) remove.reset();
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={subject ? `Delete ${subject.name}?` : "Delete subject"}
        description="Every class that takes it loses it, with its teacher."
      >
        <DialogBody>
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {remove.error.message || FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={remove.isPending}
            loadingText="Deleting…"
            onClick={() => {
              if (!subject) return;
              remove.mutate(subject.id, {
                onSuccess: () => {
                  onDone(`${subject.name} is deleted.`);
                  onOpenChange(false);
                },
              });
            }}
          >
            Delete subject
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TemplateDialog({
  open,
  templates,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  templates: { key: string; label: string }[];
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const apply = useApplySubjectTemplate();
  const [key, setKey] = useState(templates[0]?.key ?? "");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) apply.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Import a subject list"
        description="Adds the list’s subjects that aren’t here yet, matched by code. Nothing is removed or changed."
      >
        <DialogBody>
          {apply.isError && (
            <Alert tone="danger" role="alert">
              {apply.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <Field id="subject-template" label="Subject list">
            {(control) => (
              <NativeSelect
                {...control}
                value={key}
                onChange={(event) => setKey(event.target.value)}
              >
                {templates.map((template) => (
                  <option key={template.key} value={template.key}>
                    {template.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={apply.isPending}
            loadingText="Adding…"
            disabled={!key}
            onClick={() =>
              apply.mutate(key, {
                onSuccess: (result) => {
                  onDone(
                    result.added === 0
                      ? "Every subject on that list is already here."
                      : `${count(result.added)} ${result.added === 1 ? "subject" : "subjects"} added.`,
                  );
                  onOpenChange(false);
                },
              })
            }
          >
            Add subjects
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
