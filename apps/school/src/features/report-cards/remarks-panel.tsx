"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Textarea } from "@repo/ui/textarea";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { useSaveRemarks, type Card, type Remarks } from "./api";
import { REMARK_LABELS, REMARK_LIMITS, remarkChanges } from "./report-cards";

const LONG: (keyof Remarks)[] = ["conduct", "interests", "class_teacher_remark", "head_remark"];

/**
 * The class teacher's words on one card (06/08): conduct, interests, the remark and where
 * the student goes next. The head's remark shows to whole-school staff only (the API's rule).
 * Keyed by student, so moving to the next student starts afresh.
 */
export function RemarksPanel({
  card,
  term,
  head,
  onSaved,
  next,
}: {
  card: Card;
  term: string;
  head: boolean;
  onSaved: (message: string) => void;
  next?: () => void;
}) {
  const save = useSaveRemarks();
  const [typed, setTyped] = useState<Partial<Remarks>>({});
  const changes = remarkChanges(card.remarks, typed, head);
  const dirty = Object.keys(changes).length > 0;
  const published = card.status === "published";
  const fields = LONG.filter((field) => field !== "head_remark" || head);

  function submit(andNext: boolean) {
    if (!dirty) {
      if (andNext) next?.();
      return;
    }
    save.mutate(
      { student: card.student.id, term, changes },
      {
        onSuccess: () => {
          setTyped({});
          if (andNext && next) next();
          else onSaved(`Remarks saved for ${card.student.full_name}.`);
        },
      },
    );
  }

  return (
    <section
      aria-labelledby="remarks-heading"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 print:hidden"
    >
      <div>
        <h2 id="remarks-heading" className="font-display text-title text-ink">
          Remarks
        </h2>
        <p className="font-sans text-body-sm text-muted">{card.student.full_name}</p>
      </div>
      {published && (
        <Alert tone="info">
          This card is published. Unpublish the class’s cards to change the remarks.
        </Alert>
      )}
      {save.isError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit(false);
        }}
      >
        {fields.map((field) => (
          <Field
            key={field}
            id={`remark-${field}`}
            label={REMARK_LABELS[field]}
            optional
            hint={`Up to ${REMARK_LIMITS[field]} characters.`}
          >
            {(props) => (
              <Textarea
                {...props}
                rows={field === "class_teacher_remark" || field === "head_remark" ? 4 : 2}
                maxLength={REMARK_LIMITS[field]}
                disabled={published}
                value={typed[field] ?? card.remarks[field]}
                onChange={(event) => {
                  const value = event.target.value;
                  setTyped((current) => ({ ...current, [field]: value }));
                }}
              />
            )}
          </Field>
        ))}
        <Field
          id="remark-promoted_to"
          label={REMARK_LABELS.promoted_to}
          optional
          hint="For the last term of the year, e.g. JHS 3."
        >
          {(props) => (
            <Input
              {...props}
              maxLength={REMARK_LIMITS.promoted_to}
              disabled={published}
              value={typed.promoted_to ?? card.remarks.promoted_to}
              onChange={(event) => {
                const value = event.target.value;
                setTyped((current) => ({ ...current, promoted_to: value }));
              }}
            />
          )}
        </Field>
        {!published && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="outline"
              disabled={!dirty}
              loading={save.isPending}
              loadingText="Saving…"
            >
              Save
            </Button>
            {next && (
              <Button
                type="button"
                variant="brand"
                loading={save.isPending}
                loadingText="Saving…"
                onClick={() => submit(true)}
              >
                {dirty ? "Save and next" : "Next student"}
              </Button>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
