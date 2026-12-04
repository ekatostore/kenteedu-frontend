"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { ArrowDown, ArrowUp, Check, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import {
  useAddLevel,
  useAddSection,
  useApplyTemplate,
  useClassesStep,
  useDeleteLevel,
  useDeleteSection,
  useReorderLevels,
  useSaveClasses,
  useUpdateLevel,
  type ClassesStep as ClassesStepData,
  type GradeLevel,
} from "./api";
import { nextSection } from "./sections";
import { StepCard, StepError, StepFrame, StepLoading } from "./setup-shell";
import { SaveProblem, StepActions, useStepSave } from "./step-actions";

const TITLE = "Classes & grade levels";

/** The stages a grade level can belong to (backend apps/academics/templates.py STAGE_GROUPS). */
const GROUPS = [
  { value: "kindergarten", label: "Kindergarten" },
  { value: "primary", label: "Primary" },
  { value: "jhs", label: "JHS" },
  { value: "shs", label: "SHS" },
  { value: "other", label: "Other" },
] as const;

function messageOf(failure: unknown): string {
  return failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;
}

/** Changes on this step save at once; their problems show in one place. */
function useProblem() {
  const [problem, setProblem] = useState<string | null>(null);
  const report = (failure: unknown) => setProblem(messageOf(failure));
  return { problem, setProblem, report };
}

function TemplateCard({
  data,
  onProblem,
}: {
  data: ClassesStepData;
  onProblem: (failure: unknown) => void;
}) {
  const apply = useApplyTemplate();
  const [asking, setAsking] = useState<string | null>(null);
  const hasLevels = data.levels.length > 0;
  const askingLabel = data.templates.find((item) => item.key === asking)?.label;

  function run(key: string) {
    setAsking(null);
    apply.mutate(key, { onError: onProblem });
  }

  return (
    <StepCard
      id="template-heading"
      title="Start from a template"
      lead="Pick the levels your school teaches. You can rename, add or remove levels and sections below."
    >
      <ul className="flex flex-wrap gap-2">
        {data.templates.map((item) => {
          const suggested = item.key === data.suggested_template;
          return (
            <li key={item.key}>
              <Button
                variant="outline"
                size="sm"
                className={cn(suggested && "border-success")}
                disabled={apply.isPending}
                onClick={() => (hasLevels ? setAsking(item.key) : run(item.key))}
              >
                {suggested ? `${item.label} (suggested)` : item.label}
              </Button>
            </li>
          );
        })}
      </ul>
      {apply.isPending && (
        <p role="status" className="font-sans text-body-sm text-muted">
          Setting up the levels…
        </p>
      )}
      {asking && (
        <Alert tone="warning" title={`Start again from “${askingLabel ?? asking}”?`}>
          <div className="flex flex-col gap-3">
            <p>{`This replaces your ${data.levels.length} grade levels and their classes.`}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="brand" onClick={() => run(asking)}>
                Replace levels
              </Button>
              <Button size="sm" variant="outline" onClick={() => setAsking(null)}>
                Keep what I have
              </Button>
            </div>
          </div>
        </Alert>
      )}
    </StepCard>
  );
}

function LevelRow({
  level,
  first,
  last,
  onMove,
  onProblem,
}: {
  level: GradeLevel;
  first: boolean;
  last: boolean;
  onMove: (direction: -1 | 1) => void;
  onProblem: (failure: unknown) => void;
}) {
  const update = useUpdateLevel();
  const remove = useDeleteLevel();
  const addSection = useAddSection();
  const removeSection = useDeleteSection();

  // The capacity field follows the saved value until it's being edited.
  const [saved, setSaved] = useState(level.default_capacity);
  const [capacity, setCapacity] = useState(String(level.default_capacity));
  if (saved !== level.default_capacity) {
    setSaved(level.default_capacity);
    setCapacity(String(level.default_capacity));
  }

  function saveCapacity() {
    const value = Math.round(Number(capacity));
    if (!Number.isFinite(value) || value < 1 || value > 200) {
      setCapacity(String(level.default_capacity));
      return;
    }
    if (value === level.default_capacity) return;
    update.mutate(
      { id: level.id, default_capacity: value, apply_capacity_to_classes: true },
      { onError: onProblem },
    );
  }

  const sections = level.classes.map((item) => item.section);

  return (
    <tr className="border-t border-line align-top">
      <th scope="row" className="px-4 py-3 text-left">
        <span className="block font-bold text-ink">{level.name}</span>
        <span className="block text-caption font-normal text-muted">
          {level.group_label || level.group}
        </span>
      </th>
      <td className="px-4 py-3">
        <ul className="flex flex-wrap items-center gap-2" aria-label={`Sections of ${level.name}`}>
          {level.classes.map((item) => (
            <li
              key={item.id}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-sunken ps-3 pe-1 text-label text-ink"
            >
              {item.section}
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                disabled={removeSection.isPending}
                onClick={() => removeSection.mutate(item.id, { onError: onProblem })}
                className="hover-tint flex size-7 items-center justify-center rounded-full text-muted focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-success"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
          <li>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Add a section to ${level.name}`}
              loading={addSection.isPending}
              onClick={() =>
                addSection.mutate(
                  {
                    level: level.id,
                    section: nextSection(sections),
                    capacity: level.default_capacity,
                  },
                  { onError: onProblem },
                )
              }
            >
              <Plus aria-hidden="true" />
            </Button>
          </li>
        </ul>
      </td>
      <td className="px-4 py-3">
        <Input
          aria-label={`Students per class in ${level.name}`}
          type="number"
          inputMode="numeric"
          min={1}
          max={200}
          className="w-24"
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          onBlur={saveCapacity}
          onKeyDown={(event) => {
            if (event.key === "Enter") saveCapacity();
          }}
        />
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${level.name} up`}
            disabled={first}
            onClick={() => onMove(-1)}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${level.name} down`}
            disabled={last}
            onClick={() => onMove(1)}
          >
            <ArrowDown aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-danger"
            aria-label={`Delete ${level.name}`}
            loading={remove.isPending}
            onClick={() => remove.mutate(level.id, { onError: onProblem })}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function AddLevelForm({ onProblem }: { onProblem: (failure: unknown) => void }) {
  const add = useAddLevel();
  const [name, setName] = useState("");
  const [group, setGroup] = useState("primary");
  const [capacity, setCapacity] = useState("35");
  const [error, setError] = useState<string | undefined>();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Give the grade level a name, like Basic 7.");
      return;
    }
    setError(undefined);
    const size = Math.round(Number(capacity));
    add.mutate(
      {
        name: name.trim(),
        group,
        default_capacity: Number.isFinite(size) && size > 0 ? size : 35,
        sections: ["A"],
      },
      {
        onSuccess: () => setName(""),
        onError: (failure) => {
          if (failure instanceof ApiError && failure.fieldErrors.name?.[0]) {
            setError(failure.fieldErrors.name[0]);
          } else onProblem(failure);
        },
      },
    );
  }

  return (
    <form
      onSubmit={submit}
      aria-label="Add a grade level"
      className="grid gap-4 rounded-xl bg-surface-subtle p-4 sm:grid-cols-[minmax(0,1fr)_12rem_8rem_auto] sm:items-end"
    >
      <Field label="New grade level" error={error}>
        {(control) => (
          <Input
            {...control}
            placeholder="e.g. Basic 7"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )}
      </Field>
      <Field label="Stage">
        {(control) => (
          <NativeSelect
            {...control}
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          >
            {GROUPS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="Per class">
        {(control) => (
          <Input
            {...control}
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
        )}
      </Field>
      <Button type="submit" variant="brand" loading={add.isPending} loadingText="Adding…">
        <Plus aria-hidden="true" /> Add level
      </Button>
    </form>
  );
}

function LevelsCard({
  data,
  onProblem,
}: {
  data: ClassesStepData;
  onProblem: (failure: unknown) => void;
}) {
  const reorder = useReorderLevels();
  const levels = data.levels;

  function move(index: number, direction: -1 | 1) {
    const ids = levels.map((level) => level.id);
    const target = index + direction;
    const moving = ids[index];
    const other = ids[target];
    if (moving === undefined || other === undefined) return;
    ids[index] = other;
    ids[target] = moving;
    reorder.mutate(ids, { onError: onProblem });
  }

  return (
    <StepCard
      id="levels-heading"
      title="Grade levels and sections"
      lead="Each section is a class (Basic 1A, Basic 1B…). Changes here save straight away."
    >
      {levels.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center font-sans text-body-sm text-muted">
          No grade levels yet. Start from a template above, or add them one by one.
        </p>
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[40rem] font-sans text-body-sm">
            <caption className="sr-only">Grade levels, their sections and class sizes</caption>
            <thead className="bg-surface-subtle text-left text-label text-ink-soft">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Grade level
                </th>
                <th scope="col" className="px-4 py-3">
                  Sections
                </th>
                <th scope="col" className="px-4 py-3">
                  Students per class
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {levels.map((level, index) => (
                <LevelRow
                  key={level.id}
                  level={level}
                  first={index === 0}
                  last={index === levels.length - 1}
                  onMove={(direction) => move(index, direction)}
                  onProblem={onProblem}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AddLevelForm onProblem={onProblem} />
    </StepCard>
  );
}

function DepartmentsCard({
  names,
  suggestions,
  onChange,
}: {
  names: string[];
  suggestions: string[];
  onChange: (names: string[]) => void;
}) {
  const [custom, setCustom] = useState("");
  const chosen = new Set(names.map((name) => name.toLowerCase()));
  const all = [
    ...suggestions,
    ...names.filter(
      (name) => !suggestions.some((item) => item.toLowerCase() === name.toLowerCase()),
    ),
  ];

  function toggle(name: string) {
    onChange(
      chosen.has(name.toLowerCase())
        ? names.filter((item) => item.toLowerCase() !== name.toLowerCase())
        : [...names, name],
    );
  }

  function addCustom(event: FormEvent) {
    event.preventDefault();
    const name = custom.trim().replace(/\s+/g, " ");
    if (!name) return;
    if (!chosen.has(name.toLowerCase())) onChange([...names, name]);
    setCustom("");
  }

  return (
    <StepCard
      id="departments-heading"
      title="Departments"
      lead="Optional. Departments group subjects and teachers; heads of department can review marks."
    >
      <ul className="flex flex-wrap gap-2">
        {all.map((name) => {
          const on = chosen.has(name.toLowerCase());
          return (
            <li key={name}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(name)}
                className={cn(
                  "hover-tint inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 font-sans text-label focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-success",
                  on
                    ? "border-success bg-success-soft text-success-ink"
                    : "border-field bg-surface-raised text-ink-soft",
                )}
              >
                {on && <Check aria-hidden="true" className="size-4" />}
                {name}
              </button>
            </li>
          );
        })}
      </ul>
      <form
        onSubmit={addCustom}
        aria-label="Add a department"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <Field label="Another department" className="sm:w-72">
          {(control) => (
            <Input
              {...control}
              placeholder="e.g. Technical Skills"
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="outline">
          Add
        </Button>
      </form>
    </StepCard>
  );
}

function ClassesForm({ data }: { data: ClassesStepData }) {
  const save = useSaveClasses();
  const actions = useProblem();
  const [departments, setDepartments] = useState(() => data.departments.map((item) => item.name));
  const [missing, setMissing] = useState<string | null>(null);

  const step = useStepSave("classes", async (kind) => {
    if (kind === "continue" && data.summary.classes === 0) {
      setMissing("Add at least one class before you continue. Start from a template if it helps.");
      return false;
    }
    setMissing(null);
    await save.mutateAsync({ departments, draft: kind === "draft" });
    return true;
  });

  return (
    <StepFrame
      step="classes"
      title={TITLE}
      lead="Set up the levels your school teaches and how many classes (sections) each one has."
      footer={<StepActions step="classes" save={step} />}
    >
      <SaveProblem problem={step.problem ?? missing} />
      {actions.problem && (
        <Alert tone="danger" role="alert" title="That change didn’t save">
          <div className="flex flex-col gap-2">
            <p>{actions.problem}</p>
            <div>
              <Button size="sm" variant="outline" onClick={() => actions.setProblem(null)}>
                Dismiss
              </Button>
            </div>
          </div>
        </Alert>
      )}
      {data.templates.length > 0 && <TemplateCard data={data} onProblem={actions.report} />}
      <LevelsCard data={data} onProblem={actions.report} />
      <DepartmentsCard
        names={departments}
        suggestions={data.department_suggestions}
        onChange={setDepartments}
      />
      <p
        aria-live="polite"
        className="rounded-xl bg-surface-subtle px-4 py-3 font-sans text-body-sm text-ink-soft"
      >
        {data.summary.sentence}
      </p>
    </StepFrame>
  );
}

/** Step 4 (03/06): grade levels, their sections (classes), and departments. */
export function ClassesStep() {
  const classes = useClassesStep();
  if (classes.isPending) return <StepLoading step="classes" title={TITLE} />;
  if (classes.isError) {
    return (
      <StepError
        step="classes"
        title={TITLE}
        message={classes.error.message}
        onRetry={() => void classes.refetch()}
      />
    );
  }
  return <ClassesForm data={classes.data} />;
}
