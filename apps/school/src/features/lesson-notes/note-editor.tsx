"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Textarea } from "@repo/ui/textarea";
import { Plus, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { useNoteAction, useSaveNote, type Lesson, type Note, type NoteOptions } from "./api";
import {
  CURRICULUM_FIELDS,
  emptyLesson,
  LESSON_PHASES,
  noteBody,
  validateNote,
  valuesFrom,
  weekDays,
  type NoteErrors,
  type NoteValues,
} from "./lesson-notes";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const FIELD_KEYS = [
  "week_starting",
  "subject",
  "classes",
  "lessons",
  ...CURRICULUM_FIELDS.map((field) => field.key),
  "subject_notes",
] as const;

function LessonCard({
  index,
  lesson,
  days,
  onChange,
  onRemove,
}: {
  index: number;
  lesson: Lesson;
  days: { value: string; label: string }[];
  onChange: (next: Lesson) => void;
  onRemove: (() => void) | null;
}) {
  const id = `lesson-${index}`;
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-title text-ink">{`Lesson ${index + 1}`}</h3>
        {onRemove && (
          <Button variant="ghost" size="sm" className="text-danger-ink" onClick={onRemove}>
            <Trash2 aria-hidden="true" /> Remove
            <span className="sr-only">{` lesson ${index + 1}`}</span>
          </Button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${id}-date`} label="Day" optional>
          {(control) => (
            <NativeSelect
              {...control}
              value={lesson.date}
              onChange={(event) => onChange({ ...lesson, date: event.target.value })}
            >
              <option value="">Not set</option>
              {days.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id={`${id}-duration`} label="Duration" optional hint="e.g. 2 periods, 70 minutes">
          {(control) => (
            <Input
              {...control}
              maxLength={60}
              value={lesson.duration}
              onChange={(event) => onChange({ ...lesson, duration: event.target.value })}
            />
          )}
        </Field>
      </div>
      {LESSON_PHASES.map((phase) => (
        <Field key={phase.key} id={`${id}-${phase.key}`} label={phase.label} hint={phase.hint}>
          {(control) => (
            <Textarea
              {...control}
              rows={phase.key === "main" ? 5 : 3}
              value={lesson[phase.key]}
              onChange={(event) =>
                onChange({ ...lesson, [phase.key]: event.target.value } as Lesson)
              }
            />
          )}
        </Field>
      ))}
    </li>
  );
}

/** Write or change a weekly lesson note: save as a draft, or submit it for review. */
export function NoteEditor({
  options,
  note,
  defaults,
  onSaved,
}: {
  options: NoteOptions;
  note: Note | null;
  defaults?: { week?: string; subject?: string; classes?: string[] };
  onSaved: (note: Note, message: string) => void;
}) {
  const save = useSaveNote();
  const action = useNoteAction();
  const [values, setValues] = useState<NoteValues>(() => valuesFrom(note, defaults));
  const [errors, setErrors] = useState<NoteErrors>({});
  const [problem, setProblem] = useState<{ text: string; duplicate?: string } | null>(null);
  const set = (next: Partial<NoteValues>) => setValues((current) => ({ ...current, ...next }));

  const taught = options.teaching.find((item) => item.subject.id === values.subject);
  const days = weekDays(values.week_starting);
  const busy = save.isPending || action.isPending;

  function fail(failure: unknown) {
    if (!(failure instanceof ApiError)) {
      setProblem({ text: FALLBACK_ERROR });
      return;
    }
    const fields: NoteErrors = {};
    for (const key of FIELD_KEYS) {
      const message = failure.fieldErrors[key]?.[0];
      if (message) fields[key] = message;
    }
    setErrors(fields);
    setProblem({
      text: failure.message || FALLBACK_ERROR,
      duplicate: failure.code === "duplicate" ? failure.fieldErrors.id?.[0] : undefined,
    });
  }

  function run(submit: boolean) {
    const found = validateNote(values);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    save.mutate(
      { id: note?.id, body: noteBody(values) },
      {
        onSuccess: (saved) => {
          if (!submit) {
            onSaved(saved, "Your note is saved as a draft.");
            return;
          }
          action.mutate(
            { id: saved.id, action: "submit" },
            {
              onSuccess: (sent) =>
                onSaved(
                  sent,
                  sent.submitted_late
                    ? "Submitted for review (after the due day)."
                    : "Submitted for review.",
                ),
              onError: (failure) => {
                fail(failure);
                // It's saved, so a new note now has an address of its own.
                if (!note) onSaved(saved, "Saved as a draft, but not submitted yet.");
              },
            },
          );
        },
        onError: fail,
      },
    );
  }

  const missing = note ? Object.values(note.missing) : [];

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        run(false);
      }}
    >
      {problem && (
        <Alert tone="danger" role="alert">
          {problem.text}{" "}
          {problem.duplicate && (
            <Link href={`/lesson-notes/${problem.duplicate}`} className="font-bold underline">
              Open that note
            </Link>
          )}
        </Alert>
      )}
      {note?.status === "draft" && missing.length > 0 && (
        <Alert tone="info" title="Before you submit">
          {missing.join(" ")}
        </Alert>
      )}

      <section aria-labelledby="note-what" className={card}>
        <h2 id="note-what" className="font-display text-title text-ink">
          Week, subject and classes
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field id="note-week" label="Teaching week" required error={errors.week_starting}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.week_starting}
                onChange={(event) => {
                  const allowed = new Set(weekDays(event.target.value).map((day) => day.value));
                  set({
                    week_starting: event.target.value,
                    lessons: values.lessons.map((lesson) =>
                      allowed.has(lesson.date) ? lesson : { ...lesson, date: "" },
                    ),
                  });
                }}
              >
                <option value="">Choose a week</option>
                {options.weeks.map((week) => (
                  <option key={week.starts_on} value={week.starts_on}>
                    {week.is_break ? `${week.label} (mid-term break)` : week.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="note-subject"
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
                  const classes = next?.classes.map((item) => item.id) ?? [];
                  set({
                    subject: event.target.value,
                    // One class: chosen for them. Several streams: they tick which.
                    classes: classes.length === 1 ? classes : [],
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
        </div>
        <FieldSet
          legend="Classes"
          error={errors.classes}
          className="mt-5"
          hint={
            taught
              ? "Tick every stream this note is for (the same lessons for each)."
              : "Choose the subject first."
          }
        >
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {(taught?.classes ?? []).map((item) => (
              <Checkbox
                key={item.id}
                label={item.name}
                checked={values.classes.includes(item.id)}
                onChange={(event) =>
                  set({
                    classes: event.target.checked
                      ? [...values.classes, item.id]
                      : values.classes.filter((id) => id !== item.id),
                  })
                }
              />
            ))}
          </div>
        </FieldSet>
      </section>

      <section aria-labelledby="note-curriculum" className={card}>
        <h2 id="note-curriculum" className="font-display text-title text-ink">
          Curriculum
        </h2>
        <p className="mt-1 font-sans text-body-sm text-ink-soft">
          From the NaCCA curriculum for this subject and level.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {CURRICULUM_FIELDS.map((field) => (
            <Field
              key={field.key}
              id={`note-${field.key}`}
              label={field.label}
              hint={field.hint || undefined}
              error={errors[field.key]}
              className={field.rows > 0 ? "sm:col-span-2" : undefined}
            >
              {(control) =>
                field.rows > 0 ? (
                  <Textarea
                    {...control}
                    rows={field.rows}
                    value={values[field.key]}
                    onChange={(event) =>
                      set({ [field.key]: event.target.value } as Partial<NoteValues>)
                    }
                  />
                ) : (
                  <Input
                    {...control}
                    maxLength={field.key === "key_words" ? 300 : 200}
                    value={values[field.key]}
                    onChange={(event) =>
                      set({ [field.key]: event.target.value } as Partial<NoteValues>)
                    }
                  />
                )
              }
            </Field>
          ))}
        </div>
      </section>

      <section aria-labelledby="note-lessons" className={card}>
        <h2 id="note-lessons" className="font-display text-title text-ink">
          Lessons
        </h2>
        <p className="mt-1 font-sans text-body-sm text-ink-soft">
          One for each lesson this week, in the three phases.
        </p>
        {errors.lessons && (
          <Alert tone="danger" className="mt-3">
            {errors.lessons}
          </Alert>
        )}
        <ol className="mt-4 flex flex-col gap-4">
          {values.lessons.map((lesson, index) => (
            <LessonCard
              key={index}
              index={index}
              lesson={lesson}
              days={days}
              onChange={(next) =>
                set({ lessons: values.lessons.map((item, i) => (i === index ? next : item)) })
              }
              onRemove={
                values.lessons.length > 1
                  ? () => set({ lessons: values.lessons.filter((_, i) => i !== index) })
                  : null
              }
            />
          ))}
        </ol>
        {values.lessons.length < 10 && (
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => set({ lessons: [...values.lessons, emptyLesson()] })}
          >
            <Plus aria-hidden="true" /> Add a lesson
          </Button>
        )}
      </section>

      <section aria-labelledby="note-notes" className={card}>
        <Field
          id="note-subject-notes"
          label={
            <span id="note-notes" className="font-display text-title text-ink">
              Subject notes
            </span>
          }
          hint="The explanations and notes learners copy or study."
          error={errors.subject_notes}
        >
          {(control) => (
            <Textarea
              {...control}
              rows={10}
              value={values.subject_notes}
              onChange={(event) => set({ subject_notes: event.target.value })}
            />
          )}
        </Field>
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="submit"
          variant="outline"
          disabled={busy}
          loading={save.isPending && !action.isPending}
          loadingText="Saving…"
        >
          Save draft
        </Button>
        <Button
          disabled={busy}
          loading={action.isPending}
          loadingText="Submitting…"
          onClick={() => run(true)}
        >
          <Send aria-hidden="true" /> Submit for review
        </Button>
      </div>
    </form>
  );
}
