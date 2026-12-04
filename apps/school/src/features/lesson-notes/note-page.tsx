"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ArrowLeft, Check, Copy, Printer, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";

import {
  useDeleteNote,
  useNote,
  useNoteAction,
  useNoteOptions,
  type Note,
  type NoteOptions,
} from "./api";
import { CURRICULUM_FIELDS, dueLine, LESSON_PHASES, shortDate, STATUS_TONE } from "./lesson-notes";
import { NoteEditor } from "./note-editor";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6 print:border-0 print:p-0";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function BackLink() {
  return (
    <Link
      href="/lesson-notes"
      className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success print:hidden"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> All lesson notes
    </Link>
  );
}

function StatusBanner({ note }: { note: Note }) {
  if (note.status === "returned")
    return (
      <Alert tone="warning" title={`Sent back by ${note.reviewed_by || "the reviewer"}`}>
        {note.review_comment}
      </Alert>
    );
  if (note.status === "approved")
    return (
      <Alert tone="success" title={`Approved by ${note.reviewed_by || "the reviewer"}`}>
        {note.review_comment ||
          (note.reviewed_at ? `On ${stamp(note.reviewed_at)}.` : "No comment.")}
      </Alert>
    );
  if (note.status === "submitted")
    return (
      <Alert tone="info" title="Waiting for review">
        {`${note.submitted_at ? `Submitted ${stamp(note.submitted_at)}` : "Submitted"}${
          note.submitted_late ? ", after the due day." : "."
        }`}
      </Alert>
    );
  return null;
}

/** The note as reviewers (and the teacher, once submitted) read and print it. */
function NoteView({ note }: { note: Note }) {
  const filled = CURRICULUM_FIELDS.filter((field) => note[field.key].trim());
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="view-curriculum" className={card}>
        <h2 id="view-curriculum" className="font-display text-title text-ink">
          Curriculum
        </h2>
        {filled.length === 0 ? (
          <p className="mt-2 font-sans text-body-sm text-muted">Nothing written yet.</p>
        ) : (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {filled.map((field) => (
              <div key={field.key} className={field.rows > 0 ? "sm:col-span-2" : undefined}>
                <dt className="font-sans text-caption font-bold text-muted uppercase">
                  {field.label}
                </dt>
                <dd className="mt-1 font-sans text-body whitespace-pre-line text-ink">
                  {note[field.key]}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <section aria-labelledby="view-lessons" className={card}>
        <h2 id="view-lessons" className="font-display text-title text-ink">
          Lessons
        </h2>
        {note.lessons.length === 0 ? (
          <p className="mt-2 font-sans text-body-sm text-muted">No lessons yet.</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-4">
            {note.lessons.map((lesson, index) => (
              <li
                // Lessons have no id of their own; their order is what identifies them.
                key={`${index}-${lesson.date}`}
                className="rounded-xl border border-line p-4 print:break-inside-avoid"
              >
                <h3 className="font-sans text-body font-bold text-ink">
                  {[
                    `Lesson ${index + 1}`,
                    lesson.date ? shortDate(lesson.date) : "",
                    lesson.duration,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </h3>
                <dl className="mt-3 flex flex-col gap-3">
                  {LESSON_PHASES.filter((phase) => lesson[phase.key].trim()).map((phase) => (
                    <div key={phase.key}>
                      <dt className="font-sans text-caption font-bold text-muted uppercase">
                        {phase.label}
                      </dt>
                      <dd className="mt-1 font-sans text-body whitespace-pre-line text-ink">
                        {lesson[phase.key]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
        )}
      </section>
      {note.subject_notes.trim() && (
        <section aria-labelledby="view-notes" className={card}>
          <h2 id="view-notes" className="font-display text-title text-ink">
            Subject notes
          </h2>
          <p className="mt-3 font-sans text-body whitespace-pre-line text-ink">
            {note.subject_notes}
          </p>
        </section>
      )}
    </div>
  );
}

function ReviewDialog({
  note,
  mode,
  onOpenChange,
  onDone,
}: {
  note: Note;
  mode: "approve" | "return" | null;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const action = useNoteAction();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | undefined>();
  const approving = mode === "approve";
  return (
    <Dialog
      open={mode !== null}
      onOpenChange={(open) => {
        if (!open) {
          action.reset();
          setComment("");
          setError(undefined);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={approving ? "Approve this note" : "Send back for changes"}
        description={`${note.subject.name} · ${note.classes_label} · ${note.week.label}. ${note.teacher.full_name} is told${approving ? "" : " and can edit it again"}.`}
      >
        <form
          id="review-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!approving && !comment.trim()) {
              setError("Say what the teacher should change.");
              return;
            }
            action.mutate(
              { id: note.id, action: approving ? "approve" : "return", body: { comment } },
              {
                onSuccess: () => {
                  onDone(approving ? "The note is approved." : "The note is sent back.");
                  onOpenChange(false);
                },
              },
            );
          }}
        >
          <DialogBody>
            {action.isError && (
              <Alert tone="danger" role="alert">
                {message(action.error)}
              </Alert>
            )}
            <Field
              id="review-comment"
              label={approving ? "Comment" : "What to change"}
              optional={approving}
              required={!approving}
              error={error}
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={4}
                  maxLength={1000}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            type="submit"
            form="review-form"
            variant={approving ? "primary" : "danger"}
            loading={action.isPending}
            loadingText="Saving…"
          >
            {approving ? <Check aria-hidden="true" /> : <Undo2 aria-hidden="true" />}
            {approving ? "Approve" : "Send back"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CopyDialog({
  note,
  options,
  open,
  onOpenChange,
}: {
  note: Note;
  options: NoteOptions;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const action = useNoteAction();
  const later = options.weeks.filter((week) => week.starts_on > note.week.starts_on);
  const [week, setWeek] = useState(later[0]?.starts_on ?? "");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) action.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Copy to another week"
        description="A new draft with the same curriculum, lessons and notes. Set the days again."
      >
        <DialogBody>
          {action.isError && (
            <Alert tone="danger" role="alert">
              {message(action.error)}
            </Alert>
          )}
          <Field id="copy-week" label="Week">
            {(control) => (
              <NativeSelect
                {...control}
                value={week}
                onChange={(event) => setWeek(event.target.value)}
              >
                {options.weeks.map((item) => (
                  <option key={item.starts_on} value={item.starts_on}>
                    {item.label}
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
            loading={action.isPending}
            loadingText="Copying…"
            disabled={!week}
            onClick={() =>
              action.mutate(
                { id: note.id, action: "copy", body: { week_starting: week } },
                { onSuccess: (made) => router.push(`/lesson-notes/${made.id}`) },
              )
            }
          >
            <Copy aria-hidden="true" /> Copy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  note,
  open,
  onOpenChange,
}: {
  note: Note;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const remove = useDeleteNote();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Delete this draft?"
        description={`${note.subject.name} · ${note.week.label}. This can’t be undone.`}
      >
        <DialogBody>
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {message(remove.error)}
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
            onClick={() =>
              remove.mutate(note.id, { onSuccess: () => router.push("/lesson-notes") })
            }
          >
            <Trash2 aria-hidden="true" /> Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Loaded({ note }: { note: Note }) {
  const options = useNoteOptions(note.term.id);
  const [review, setReview] = useState<"approve" | "return" | null>(null);
  const [copying, setCopying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <BackLink />
      <div role="status" className={notice ? "print:hidden" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <div className="flex flex-wrap items-center gap-3 font-sans text-body-sm text-ink-soft">
        <Badge tone={STATUS_TONE[note.status] ?? "neutral"}>{note.status_label}</Badge>
        {note.submitted_late && note.status !== "draft" && <Badge tone="warning">Late</Badge>}
        <span>{dueLine(note)}</span>
        <span className="ms-auto flex flex-wrap gap-2 print:hidden">
          {note.can_review && note.status === "submitted" && (
            <Button size="sm" onClick={() => setReview("approve")}>
              <Check aria-hidden="true" /> Approve
            </Button>
          )}
          {note.can_review && (
            <Button size="sm" variant="outline" onClick={() => setReview("return")}>
              <Undo2 aria-hidden="true" /> Send back
            </Button>
          )}
          {note.mine && options.data && (
            <Button size="sm" variant="outline" onClick={() => setCopying(true)}>
              <Copy aria-hidden="true" /> Copy to another week
            </Button>
          )}
          {!note.can_edit && (
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer aria-hidden="true" /> Print
            </Button>
          )}
          {note.can_delete && (
            <Button
              size="sm"
              variant="ghost"
              className="text-danger-ink"
              onClick={() => setDeleting(true)}
            >
              <Trash2 aria-hidden="true" /> Delete draft
            </Button>
          )}
        </span>
      </div>
      <StatusBanner note={note} />
      {note.can_edit ? (
        options.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : options.isError ? (
          <Alert tone="danger" role="alert">
            {options.error.message}
          </Alert>
        ) : (
          <NoteEditor
            key={`${note.id}-${note.status}`}
            options={options.data}
            note={note}
            onSaved={(_, text) => {
              setNotice(text);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )
      ) : (
        <NoteView note={note} />
      )}
      <ReviewDialog
        note={note}
        mode={review}
        onOpenChange={(open) => {
          if (!open) setReview(null);
        }}
        onDone={setNotice}
      />
      {options.data && (
        <CopyDialog note={note} options={options.data} open={copying} onOpenChange={setCopying} />
      )}
      <DeleteDialog note={note} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

/** One lesson note (/lesson-notes/<id>): the teacher edits it; reviewers approve it. */
export function NotePage({ id }: { id: string }) {
  const note = useNote(id);
  const params = useSearchParams();
  const created = params.get("saved") === "1";
  const data = note.data;
  const missing = note.error instanceof ApiError && note.error.status === 404;
  return (
    <>
      <PageHeader
        eyebrow="Academics / Lesson notes"
        title={data ? `${data.subject.name} · Week ${data.week.number}` : "Lesson note"}
        description={
          data
            ? `${data.classes_label} · ${data.teacher.full_name} · ${data.week.label}`
            : undefined
        }
      />
      <RequiresAccess module="lesson_notes">
        {note.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : note.isError ? (
          <div className="flex flex-col gap-5">
            <BackLink />
            <Alert
              tone={missing ? "info" : "danger"}
              role="alert"
              title={missing ? "This note isn’t available" : "We couldn’t load it"}
            >
              {missing
                ? "It may have been deleted, or it isn’t yours to open."
                : note.error.message}
            </Alert>
          </div>
        ) : (
          <>
            {created && (
              <Alert tone="success" className="mb-5 print:hidden">
                Your note is saved as a draft.
              </Alert>
            )}
            <Loaded note={note.data} />
          </>
        )}
      </RequiresAccess>
    </>
  );
}
