"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { Section } from "@/features/profile/security-cards";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useClassOptions,
  useEnroll,
  useStudent,
  useUpdateStudent,
  type ClassOption,
  type Student,
} from "./api";
import { GuardianFields } from "./guardian-fields";
import {
  BLOOD_GROUPS,
  emptyGuardian,
  emptyHealth,
  emptyStudent,
  enrollInput,
  errorsFromApi,
  NATIONALITIES,
  updateInput,
  validateGuardians,
  validateHealth,
  validateStudent,
  type FormErrors,
  type GuardianDraft,
  type HealthValues,
  type StudentValues,
} from "./student-form";

function isoToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function valuesFrom(student: Student, classes: ClassOption[]): StudentValues {
  const current = classes.find((option) => option.id === student.school_class?.id);
  return {
    first_name: student.first_name,
    middle_name: student.middle_name,
    last_name: student.last_name,
    date_of_birth: student.date_of_birth ?? "",
    gender: student.gender,
    nationality: student.nationality || "Ghanaian",
    religion: student.religion,
    home_languages: student.home_languages,
    address: student.address,
    digital_address: student.digital_address,
    house: student.house,
    admission_number: student.admission_number,
    admission_date: student.admission_date ?? "",
    level: current?.level ?? "",
    school_class: student.school_class?.id ?? "",
    previous_school: student.previous_school,
  };
}

function healthFrom(student: Student): HealthValues | null {
  if (!student.health) return null;
  return { ...student.health };
}

/** "JHS 1A · 38 / 40" (and "full" when it is). */
function classLabel(option: ClassOption): string {
  const base = `${option.name} · ${option.enrolled} / ${option.capacity}`;
  return option.free <= 0 ? `${base} (full)` : base;
}

function StudentForm({
  classes,
  student,
  startClass,
}: {
  classes: ClassOption[];
  student?: Student;
  /** "Add student" on a class's page (06/09) starts with that class chosen. */
  startClass?: string;
}) {
  const { account, can } = useSession();
  const router = useRouter();
  const editing = student !== undefined;
  const enroll = useEnroll();
  const update = useUpdateStudent(student?.id ?? "");
  const [today] = useState(isoToday);
  const [base] = useState(() => {
    if (student) return valuesFrom(student, classes);
    const chosen = classes.find((option) => option.id === startClass);
    const empty = emptyStudent(today);
    return chosen ? { ...empty, level: chosen.level, school_class: chosen.id } : empty;
  });
  const [values, setValues] = useState(base);
  const [guardians, setGuardians] = useState<GuardianDraft[]>(() =>
    editing ? [] : [emptyGuardian(true)],
  );
  const showHealth = student
    ? can("health", "edit") && student.health !== null
    : can("health", "create");
  const [baseHealth] = useState<HealthValues | null>(() =>
    student ? (showHealth ? healthFrom(student) : null) : showHealth ? emptyHealth() : null,
  );
  const [health, setHealth] = useState<HealthValues | null>(baseHealth);
  const [errors, setErrors] = useState<FormErrors>({});
  const [overCapacity, setOverCapacity] = useState(false);
  const [full, setFull] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "save" | null>(null);

  const levels = [...new Set(classes.map((option) => option.level))];
  const levelClasses = classes.filter((option) => !values.level || option.level === values.level);
  const chosen = classes.find((option) => option.id === values.school_class);
  const chosenFull = Boolean(chosen && chosen.free <= 0 && chosen.id !== base.school_class);

  const set = (field: keyof StudentValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function chooseLevel(level: string) {
    setValues((current) => {
      const stillFits = classes.some(
        (option) => option.id === current.school_class && option.level === level,
      );
      return { ...current, level, school_class: stillFits ? current.school_class : "" };
    });
  }

  function handleFailure(failure: unknown) {
    if (failure instanceof ApiError) {
      if (failure.code === "class_full") {
        setFull(true);
        setErrors({ school_class: failure.message });
        return;
      }
      const fields = errorsFromApi(failure.fieldErrors);
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
        setProblem("Check the highlighted fields.");
        return;
      }
      setProblem(failure.message || FALLBACK_ERROR);
      return;
    }
    setProblem(FALLBACK_ERROR);
  }

  async function submit(kind: "draft" | "save") {
    const draft = kind === "draft";
    const found = {
      ...validateStudent(values, today),
      ...(editing ? {} : validateGuardians(guardians, draft)),
      ...(health ? validateHealth(health) : {}),
    };
    setErrors(found);
    setProblem(Object.keys(found).length > 0 ? "Check the highlighted fields." : null);
    if (Object.keys(found).length > 0) return;
    const allowOver = overCapacity;
    setBusy(kind);
    try {
      if (student) {
        const changes = updateInput(values, base, health, baseHealth, allowOver);
        if (Object.keys(changes).length > 0) await update.mutateAsync(changes);
        router.push(`/students/${student.id}`);
      } else {
        const created = await enroll.mutateAsync(
          enrollInput(values, guardians, health, { draft, allowOverCapacity: allowOver }),
        );
        router.push(`/students/${created.id}${draft ? "?saved=draft" : "?saved=enrolled"}`);
      }
    } catch (failure) {
      handleFailure(failure);
    } finally {
      setBusy(null);
    }
  }

  const text = (
    field: keyof StudentValues,
    label: string,
    options: {
      required?: boolean;
      type?: string;
      placeholder?: string;
      hint?: string;
      autoComplete?: string;
    } = {},
  ) => (
    <Field label={label} required={options.required} error={errors[field]} hint={options.hint}>
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          placeholder={options.placeholder}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  const year = account.calendar?.year;

  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert
          tone="danger"
          role="alert"
          title={editing ? "That didn’t save" : "The student wasn’t enrolled"}
        >
          {problem}
        </Alert>
      )}

      <Section
        id="personal-heading"
        title="Personal details"
        description="As written on the birth certificate."
      >
        <div className="grid gap-5 md:grid-cols-2">
          {text("first_name", "First name", { required: true, autoComplete: "off" })}
          {text("middle_name", "Middle name")}
          {text("last_name", "Last name", { required: true })}
          {text("date_of_birth", "Date of birth", { required: true, type: "date" })}
          <Field label="Gender" required error={errors.gender}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.gender}
                onChange={(event) => set("gender", event.target.value)}
              >
                <option value="">Choose…</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </NativeSelect>
            )}
          </Field>
          <Field label="Nationality" error={errors.nationality}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.nationality}
                onChange={(event) => set("nationality", event.target.value)}
              >
                {NATIONALITIES.map((nationality) => (
                  <option key={nationality} value={nationality}>
                    {nationality}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("religion", "Religion")}
          {text("home_languages", "Home language(s)", { placeholder: "e.g. Ga, English" })}
          {text("address", "Address")}
          {text("digital_address", "Digital address", { placeholder: "GA-183-2290" })}
          {text("house", "House", { hint: "For schools with houses, like Aggrey House" })}
        </div>
      </Section>

      <Section
        id="placement-heading"
        title="Admission & placement"
        description="Where the student will study this academic year."
      >
        <div className="grid gap-5 md:grid-cols-2">
          {text("admission_number", "Admission number", {
            placeholder: editing ? undefined : "Generated automatically",
            hint: editing ? undefined : "Leave empty to number automatically",
          })}
          {text("admission_date", "Admission date", { type: "date" })}
          <Field label="Academic year" hint="Students are enrolled in the current year">
            {(control) => (
              <Input {...control} readOnly value={year ? year.name : "Not set up yet"} />
            )}
          </Field>
          <Field label="Grade level">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.level}
                onChange={(event) => chooseLevel(event.target.value)}
              >
                <option value="">All levels</option>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Class / section" required error={errors.school_class}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.school_class}
                onChange={(event) => {
                  setFull(false);
                  set("school_class", event.target.value);
                }}
              >
                <option value="">Choose…</option>
                {levelClasses.map((option) => (
                  <option key={option.id} value={option.id}>
                    {classLabel(option)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("previous_school", "Previous school")}
        </div>
        {(chosenFull || full) && (
          <Alert tone="warning" title={`${chosen?.name ?? "This class"} is full`}>
            <Checkbox
              checked={overCapacity}
              onChange={(event) => setOverCapacity(event.target.checked)}
              label="Enroll anyway, over the class size"
            />
          </Alert>
        )}
      </Section>

      {!editing && (
        <Section
          id="guardians-heading"
          title="Parent / guardian"
          description="Link an existing guardian or add a new one. Siblings share guardians automatically."
        >
          {errors.guardians && (
            <p role="alert" className="font-sans text-body-sm font-semibold text-danger">
              {errors.guardians}
            </p>
          )}
          {guardians.map((guardian, index) => (
            <div
              key={index}
              className="flex flex-col gap-4 rounded-xl border border-line p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-sans text-body font-bold text-ink">
                  {index === 0 ? "First guardian" : "Second guardian"}
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  onClick={() => setGuardians((current) => current.filter((_, i) => i !== index))}
                >
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </div>
              <GuardianFields
                idPrefix={`guardian-${index}`}
                index={index}
                guardian={guardian}
                errors={errors}
                canSearch={can("guardians")}
                onChange={(changed) =>
                  setGuardians((current) =>
                    current.map((item, i) => {
                      if (i === index) return changed;
                      // One primary contact.
                      return changed.is_primary && !guardian.is_primary
                        ? { ...item, is_primary: false }
                        : item;
                    }),
                  )
                }
              />
            </div>
          ))}
          {guardians.length < 2 && (
            <div>
              <Button
                variant="ghost"
                className="text-success"
                onClick={() =>
                  setGuardians((current) => [...current, emptyGuardian(current.length === 0)])
                }
              >
                <Plus aria-hidden="true" />{" "}
                {guardians.length === 0 ? "Add a guardian" : "Add second guardian"}
              </Button>
            </div>
          )}
        </Section>
      )}

      {health && (
        <Section
          id="health-heading"
          title="Health information"
          description="Visible only to the school nurse, admins and others allowed to see health records."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Blood group">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={health.blood_group}
                  onChange={(event) => setHealth({ ...health, blood_group: event.target.value })}
                >
                  <option value="">Unknown</option>
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            {(
              [
                ["allergies", "Allergies", "e.g. peanuts, penicillin"],
                ["conditions", "Medical conditions", "e.g. asthma, sickle cell"],
                ["doctor", "Family doctor / clinic", "Name and phone"],
                ["emergency_phone", "Emergency phone", "024 410 2210"],
              ] as const
            ).map(([field, label, placeholder]) => (
              <Field key={field} label={label} error={errors[`health.${field}`]}>
                {(control) => (
                  <Input
                    {...control}
                    type={field === "emergency_phone" ? "tel" : "text"}
                    autoComplete="off"
                    placeholder={placeholder}
                    value={health[field]}
                    onChange={(event) => setHealth({ ...health, [field]: event.target.value })}
                  />
                )}
              </Field>
            ))}
          </div>
        </Section>
      )}

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success sm:mr-auto">
          <Link href={student ? `/students/${student.id}` : "/students"}>Cancel</Link>
        </Button>
        {!editing && (
          <Button
            variant="outline"
            loading={busy === "draft"}
            loadingText="Saving…"
            disabled={busy !== null}
            onClick={() => void submit("draft")}
          >
            Save as draft
          </Button>
        )}
        <Button
          loading={busy === "save"}
          loadingText="Saving…"
          disabled={busy !== null}
          onClick={() => void submit("save")}
        >
          <Check aria-hidden="true" /> {editing ? "Save changes" : "Save & enroll"}
        </Button>
      </div>
    </div>
  );
}

function FormLoading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-6">
      <Skeleton className="h-96 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function NewStudent() {
  const classes = useClassOptions();
  const params = useSearchParams();
  if (classes.isPending) return <FormLoading />;
  if (classes.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the classes">
        {classes.error.message}
      </Alert>
    );
  }
  if (classes.data.length === 0) {
    return (
      <Alert tone="warning" title="There are no classes yet">
        Add grade levels and classes in Academic setup first.
      </Alert>
    );
  }
  return <StudentForm classes={classes.data} startClass={params.get("class") ?? undefined} />;
}

/** New student enrollment (05/03). */
export function NewStudentPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Students / New"
        title="New student enrollment"
        description="Fields marked * are required. Save as a draft to finish later: the student stays Pending."
      />
      <RequiresAccess module="students" action="create">
        <NewStudent />
      </RequiresAccess>
    </>
  );
}

function EditStudent({ id }: { id: string }) {
  const student = useStudent(id);
  const classes = useClassOptions();
  if (student.isPending || classes.isPending) return <FormLoading />;
  if (student.isError || classes.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load this student">
        {(student.error ?? classes.error)?.message}
      </Alert>
    );
  }
  if (student.data.status !== "active" && student.data.status !== "pending") {
    return (
      <Alert tone="info" title={`${student.data.full_name} has left`}>
        Students who left are read-only. Restore them from their profile to make changes.
      </Alert>
    );
  }
  return <StudentForm classes={classes.data} student={student.data} />;
}

/** Edit a student: the enrollment form without the guardians (they're on the profile). */
export function EditStudentPage({ id }: { id: string }) {
  return (
    <>
      <PageHeader eyebrow="Academics / Students / Edit" title="Edit student" />
      <RequiresAccess module="students" action="edit">
        <EditStudent id={id} />
      </RequiresAccess>
    </>
  );
}
