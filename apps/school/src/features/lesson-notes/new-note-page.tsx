"use client";

import { Alert } from "@repo/ui/alert";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { RequiresAccess } from "@/features/shell/status-pages";

import { useNoteOptions } from "./api";
import { defaultWeek } from "./lesson-notes";
import { NoteEditor } from "./note-editor";

/** New lesson note (/lesson-notes/new?week=…&subject=…). */
export function NewNotePage() {
  const router = useRouter();
  const params = useSearchParams();
  const options = useNoteOptions();
  const data = options.data;
  const subject = params.get("subject") ?? data?.teaching[0]?.subject.id ?? "";
  const taught = data?.teaching.find((item) => item.subject.id === subject);
  return (
    <>
      <PageHeader
        eyebrow="Academics / Lesson notes"
        title="New lesson note"
        description={
          data
            ? `${data.term.name}. Notes are due on the ${data.settings.due_day} before the week starts.`
            : undefined
        }
      />
      <RequiresAccess module="lesson_notes" action="create">
        <div className="flex flex-col gap-5">
          <Link
            href="/lesson-notes"
            className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> All lesson notes
          </Link>
          {options.isPending ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : options.isError ? (
            <Alert tone="danger" role="alert">
              {options.error.message}
            </Alert>
          ) : options.data.teaching.length === 0 ? (
            <Alert tone="info" title="You don’t teach a subject yet">
              You can write lesson notes once an admin makes you the subject teacher of a class
              (Classes → a class → Subjects).
            </Alert>
          ) : (
            <NoteEditor
              options={options.data}
              note={null}
              defaults={{
                week: params.get("week") ?? defaultWeek(options.data),
                subject,
                classes:
                  taught && taught.classes.length === 1 ? taught.classes.map((c) => c.id) : [],
              }}
              onSaved={(note) => router.replace(`/lesson-notes/${note.id}?saved=1`)}
            />
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
