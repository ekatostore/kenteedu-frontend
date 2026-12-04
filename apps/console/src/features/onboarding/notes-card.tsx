"use client";

import { ApiError } from "@repo/api";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Field } from "@repo/ui/field";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { stamp } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import { useAddNote, useNotes } from "./api";

const MAX_LENGTH = 2000;

/** Internal notes (02/12): only the platform team sees them. */
export function NotesCard({ requestId }: { requestId: string }) {
  const { can } = useSession();
  const notes = useNotes(requestId);
  const add = useAddNote(requestId);
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function save(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) {
      setProblem("Write a note first.");
      return;
    }
    setProblem(null);
    add.mutate(body, {
      onSuccess: () => setBody(""),
      onError: (error) =>
        setProblem(
          error instanceof ApiError
            ? (error.fieldErrors.body?.[0] ?? error.message)
            : FALLBACK_ERROR,
        ),
    });
  }

  return (
    <Card aria-labelledby="notes-heading">
      <CardHeader>
        <CardTitle id="notes-heading">Notes</CardTitle>
      </CardHeader>

      {can("onboarding.manage") && (
        <form onSubmit={save} noValidate className="flex flex-col gap-4">
          <Field
            label="Add an internal note"
            error={problem ?? undefined}
            hint={
              body.length > MAX_LENGTH - 200
                ? `${body.length} of ${MAX_LENGTH} characters`
                : undefined
            }
          >
            {(control) => (
              <Textarea
                {...control}
                rows={3}
                maxLength={MAX_LENGTH}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Only the platform team can see notes"
              />
            )}
          </Field>
          <Button
            type="submit"
            variant="brand"
            size="sm"
            className="self-start"
            loading={add.isPending}
            loadingText="Saving…"
          >
            Save note
          </Button>
        </form>
      )}

      {notes.isPending && <Skeleton className="mt-5 h-16 rounded-lg" />}
      {notes.isError && (
        <p className="mt-5 font-sans text-body-sm text-danger">We couldn’t load the notes.</p>
      )}
      {notes.data && notes.data.length > 0 && (
        <ul className="mt-5 flex flex-col border-t border-line">
          {notes.data.map((note) => (
            <li key={note.id} className="flex gap-3 border-b border-line py-4 last:border-0">
              <Avatar name={note.author?.full_name ?? "?"} size="sm" />
              <div className="min-w-0 flex-1 font-sans">
                <p className="text-caption text-muted">
                  <span className="font-semibold text-ink">
                    {note.author?.full_name ?? "Someone"}
                  </span>{" "}
                  · <time dateTime={note.created_at}>{stamp(note.created_at)}</time>
                </p>
                <p className="mt-1 text-body-sm break-words whitespace-pre-line text-ink">
                  {note.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {notes.data?.length === 0 && !can("onboarding.manage") && (
        <p className="font-sans text-body-sm text-muted">No notes yet.</p>
      )}
    </Card>
  );
}
