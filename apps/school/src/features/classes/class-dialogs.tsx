"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useStaffOptions } from "@/features/academic-setup/api";
import { useSession } from "@/features/auth/session";
import { nextSection } from "@/features/setup/sections";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useDeleteClass,
  useDeleteLevel,
  useSaveClass,
  useSaveLevel,
  type Level,
  type SchoolClass,
} from "./api";
import {
  classBody,
  className,
  sectionList,
  validateClass,
  validateLevel,
  type ClassErrors,
  type ClassValues,
  type LevelValues,
} from "./classes";

/** "Add class / section" for a level, or "Edit <class>". */
export type ClassTarget =
  { kind: "add"; level: string } | { kind: "edit"; schoolClass: SchoolClass };

function errorsFrom(failure: unknown, fields: string[]): Record<string, string> {
  if (!(failure instanceof ApiError)) return {};
  const found: Record<string, string> = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    if (fields.includes(key) && messages[0]) found[key] = messages[0];
  }
  return found;
}

function ClassForm({
  target,
  levels,
  onDone,
}: {
  target: ClassTarget;
  levels: Level[];
  onDone: (message: string) => void;
}) {
  const save = useSaveClass();
  const staff = useStaffOptions();
  const { account } = useSession();
  const editing = target.kind === "edit" ? target.schoolClass : null;
  // Multi-Campus: which campus the class is on (the switcher's, or the only one, to start).
  const campusChoices = account.campuses?.choices ?? [];
  const [campus, setCampus] = useState(
    () =>
      editing?.campus?.id ||
      account.campuses?.current ||
      (campusChoices.length === 1 ? (campusChoices[0]?.id ?? "") : ""),
  );
  const [values, setValues] = useState<ClassValues>(() => {
    if (editing) {
      return {
        level: editing.level.id,
        section: editing.section,
        room: editing.room,
        capacity: String(editing.capacity),
        class_teacher: editing.class_teacher?.id ?? "",
        copy: false,
      };
    }
    const level =
      levels.find((item) => item.id === (target.kind === "add" ? target.level : "")) ?? levels[0];
    return {
      level: level?.id ?? "",
      section: nextSection(level?.classes.map((item) => item.section) ?? []),
      room: "",
      capacity: String(level?.default_capacity ?? 40),
      class_teacher: "",
      copy: (level?.classes.length ?? 0) > 0,
    };
  });
  const [errors, setErrors] = useState<ClassErrors>({});
  const level = levels.find((item) => item.id === values.level);
  const copyFrom = level?.classes[0] ?? null;
  const set = <K extends keyof ClassValues>(field: K, value: ClassValues[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  function chooseLevel(id: string) {
    const next = levels.find((item) => item.id === id);
    setValues((current) => ({
      ...current,
      level: id,
      section: nextSection(next?.classes.map((item) => item.section) ?? []),
      capacity: String(next?.default_capacity ?? current.capacity),
      copy: (next?.classes.length ?? 0) > 0,
    }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateClass(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      {
        id: editing?.id,
        ...classBody(values, copyFrom?.id ?? null, editing !== null),
        ...(campusChoices.length > 0 ? { campus: campus || null } : {}),
      },
      {
        onSuccess: (saved) =>
          onDone(editing ? `${saved.name} is saved.` : `${saved.name} is added.`),
        onError: (failure) =>
          setErrors(errorsFrom(failure, ["section", "room", "capacity", "class_teacher", "level"])),
      },
    );
  }

  const fieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {save.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="class-level" label="Grade level" required error={errors.level}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.level}
                disabled={editing !== null}
                onChange={(event) => chooseLevel(event.target.value)}
              >
                {levels.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="class-section"
            label="Section name"
            required
            error={errors.section}
            hint={level ? `Shown as “${className(level.name, values.section)}”` : undefined}
          >
            {(control) => (
              <Input
                {...control}
                maxLength={20}
                value={values.section}
                onChange={(event) => set("section", event.target.value)}
              />
            )}
          </Field>
          <Field id="class-teacher" label="Class teacher" optional error={errors.class_teacher}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.class_teacher}
                onChange={(event) => set("class_teacher", event.target.value)}
              >
                <option value="">Nobody yet</option>
                {(staff.data ?? []).map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.full_name}
                  </option>
                ))}
                {editing?.class_teacher &&
                  !staff.data?.some((person) => person.id === editing.class_teacher?.id) && (
                    <option value={editing.class_teacher.id}>
                      {editing.class_teacher.full_name}
                    </option>
                  )}
              </NativeSelect>
            )}
          </Field>
          {campusChoices.length > 0 && (
            <Field id="class-campus" label="Campus">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={campus}
                  onChange={(event) => setCampus(event.target.value)}
                >
                  {!account.campuses?.limited && <option value="">Not set</option>}
                  {campusChoices.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field id="class-room" label="Room" optional error={errors.room}>
            {(control) => (
              <Input
                {...control}
                maxLength={40}
                value={values.room}
                onChange={(event) => set("room", event.target.value)}
              />
            )}
          </Field>
          <Field id="class-capacity" label="Capacity" required error={errors.capacity}>
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.capacity}
                onChange={(event) => set("capacity", event.target.value)}
              />
            )}
          </Field>
        </div>
        {!editing && copyFrom && (
          <Checkbox
            checked={values.copy}
            onChange={(event) => set("copy", event.target.checked)}
            label={`Copy subjects and teachers from ${copyFrom.name}`}
          />
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          <Check aria-hidden="true" /> {editing ? "Save class" : "Create class"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ClassDialog({
  target,
  levels,
  onOpenChange,
  onDone,
}: {
  target: ClassTarget | null;
  levels: Level[];
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={target?.kind === "edit" ? `Edit ${target.schoolClass.name}` : "Add class / section"}
      >
        {target && (
          <ClassForm
            key={target.kind === "edit" ? target.schoolClass.id : `add:${target.level}`}
            target={target}
            levels={levels}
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

function LevelForm({
  level,
  groups,
  onDone,
}: {
  level: Level | null;
  groups: { key: string; label: string }[];
  onDone: (message: string) => void;
}) {
  const save = useSaveLevel();
  const [values, setValues] = useState<LevelValues>({
    name: level?.name ?? "",
    group: level?.group ?? groups[0]?.key ?? "other",
    default_capacity: String(level?.default_capacity ?? 40),
    sections: level ? "" : "A",
    apply_capacity: false,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LevelValues, string>>>({});
  const set = <K extends keyof LevelValues>(field: K, value: LevelValues[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateLevel(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const name = values.name.trim().replace(/\s+/g, " ");
    save.mutate(
      {
        id: level?.id,
        name,
        group: values.group,
        default_capacity: Number(values.default_capacity),
        ...(level
          ? { apply_capacity_to_classes: values.apply_capacity }
          : { sections: sectionList(values.sections) }),
      },
      {
        onSuccess: () => onDone(level ? `${name} is saved.` : `${name} is added.`),
        onError: (failure) => setErrors(errorsFrom(failure, ["name", "group", "default_capacity"])),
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
          <Field id="level-name" label="Name" required error={errors.name}>
            {(control) => (
              <Input
                {...control}
                maxLength={40}
                placeholder="JHS 1"
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
              />
            )}
          </Field>
          <Field id="level-group" label="Stage" error={errors.group}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.group}
                onChange={(event) => set("group", event.target.value)}
              >
                {groups.map((group) => (
                  <option key={group.key} value={group.key}>
                    {group.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="level-capacity"
            label="Class size"
            required
            error={errors.default_capacity}
            hint="New sections start with this capacity."
          >
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.default_capacity}
                onChange={(event) => set("default_capacity", event.target.value)}
              />
            )}
          </Field>
          {!level && (
            <Field
              id="level-sections"
              label="Sections"
              optional
              hint="Letters or names, separated by commas: A, B, C."
            >
              {(control) => (
                <Input
                  {...control}
                  value={values.sections}
                  onChange={(event) => set("sections", event.target.value)}
                />
              )}
            </Field>
          )}
        </div>
        {level && level.classes.length > 0 && (
          <Checkbox
            checked={values.apply_capacity}
            onChange={(event) => set("apply_capacity", event.target.checked)}
            label="Use this class size for its existing sections too"
          />
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={save.isPending} loadingText="Saving…">
          <Check aria-hidden="true" /> {level ? "Save grade level" : "Add grade level"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LevelDialog({
  open,
  level,
  groups,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  level: Level | null;
  groups: { key: string; label: string }[];
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={level ? `Edit ${level.name}` : "Add grade level"}
        description={level ? undefined : "Like JHS 1 or Primary 4, with its first sections."}
      >
        {open && (
          <LevelForm
            key={level?.id ?? "new"}
            level={level}
            groups={groups}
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

/** Delete a class or a whole grade level; the API refuses while either has students. */
export type DeleteTarget =
  { kind: "class"; schoolClass: SchoolClass } | { kind: "level"; level: Level };

export function DeleteDialog({
  target,
  onOpenChange,
  onDone,
}: {
  target: DeleteTarget | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const removeClass = useDeleteClass();
  const removeLevel = useDeleteLevel();
  const busy = removeClass.isPending || removeLevel.isPending;
  const failure = removeClass.error ?? removeLevel.error;
  const name = target?.kind === "class" ? target.schoolClass.name : (target?.level.name ?? "");
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          removeClass.reset();
          removeLevel.reset();
        }
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={`Delete ${name}?`}
        description={
          target?.kind === "level"
            ? "The grade level and all its sections are removed. Move any students to another class first."
            : "Move any students to another class first."
        }
      >
        <DialogBody>
          {failure && (
            <Alert tone="danger" role="alert">
              {failure.message || FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={busy}
            loadingText="Deleting…"
            onClick={() => {
              if (!target) return;
              const done = () => {
                onDone(`${name} is deleted.`);
                onOpenChange(false);
              };
              if (target.kind === "class")
                removeClass.mutate(target.schoolClass.id, { onSuccess: done });
              else removeLevel.mutate(target.level.id, { onSuccess: done });
            }}
          >
            {target?.kind === "level" ? "Delete grade level" : "Delete class"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
