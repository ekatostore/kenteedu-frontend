"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Textarea } from "@repo/ui/textarea";
import { TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";

import { SUSPEND_REASONS, useSuspendSchool, type SchoolDetail, type SuspendInput } from "./api";

const DEFAULT_MESSAGE = "This school account is paused. Please contact the school office.";

type Problems = Partial<Record<"message" | "until" | "confirm_slug", string>>;

function tomorrow(now: Date): string {
  const next = new Date(now.getTime() + 86_400_000);
  return next.toISOString().slice(0, 10);
}

function SuspendForm({ school, onDone }: { school: SchoolDetail; onDone: () => void }) {
  const suspend = useSuspendSchool(school.id);
  const [now] = useState(() => new Date());
  const [reason, setReason] = useState<SuspendInput["reason"]>("unpaid");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [until, setUntil] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notify, setNotify] = useState(true);
  const [problems, setProblems] = useState<Problems>({});
  const [topError, setTopError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Problems = {};
    if (confirm.trim().toLowerCase() !== school.slug) {
      found.confirm_slug = `Type ${school.slug} exactly to confirm.`;
    }
    if (until && until < tomorrow(now)) found.until = "Choose a date after today.";
    setProblems(found);
    setTopError(null);
    if (Object.keys(found).length > 0) return;

    suspend.mutate(
      {
        reason,
        message: message.trim(),
        until: until || null,
        confirm_slug: confirm.trim(),
        notify,
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          if (!(error instanceof ApiError)) {
            setTopError(FALLBACK_ERROR);
            return;
          }
          if (error.code === "confirmation_mismatch") {
            setProblems({ confirm_slug: error.message });
            return;
          }
          const fields: Problems = {};
          for (const key of ["message", "until", "confirm_slug"] as const) {
            const text = error.fieldErrors[key]?.[0];
            if (text) fields[key] = text;
          }
          setProblems(fields);
          if (Object.keys(fields).length === 0) setTopError(error.message || FALLBACK_ERROR);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        <p className="flex items-start gap-3 rounded-lg bg-danger-soft px-4 py-3.5 font-sans text-body-sm text-danger-ink">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>
            Staff, parents and students will be signed out and won’t be able to sign in.{" "}
            <strong>No data is deleted</strong>: the database is kept and backups continue.
          </span>
        </p>

        {topError && (
          <Alert tone="danger" role="alert">
            {topError}
          </Alert>
        )}

        <fieldset className="min-w-0">
          <legend className="mb-2 text-label text-ink-soft">Reason</legend>
          <div className="flex flex-col">
            {SUSPEND_REASONS.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-3 font-sans text-body-sm text-ink"
              >
                <input
                  type="radio"
                  name="suspend-reason"
                  value={option.value}
                  checked={reason === option.value}
                  onChange={() => setReason(option.value)}
                  className="size-5 cursor-pointer accent-success"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <Field
          label="Message shown to users on the sign-in page"
          error={problems.message}
          hint="Keep it short and say who to contact."
        >
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              maxLength={300}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Suspend until"
            optional
            error={problems.until}
            hint="Leave empty to suspend until someone lifts it."
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                min={tomorrow(now)}
                value={until}
                onChange={(event) => setUntil(event.target.value)}
              />
            )}
          </Field>
          <Field label="Type the subdomain to confirm" required error={problems.confirm_slug}>
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="none"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder={school.slug}
              />
            )}
          </Field>
        </div>

        <Checkbox
          label="Email the school admin and billing contact"
          checked={notify}
          onChange={(event) => setNotify(event.target.checked)}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant="outline"
          className="border-danger text-danger"
          loading={suspend.isPending}
          loadingText="Suspending…"
        >
          Suspend school
        </Button>
      </DialogFooter>
    </form>
  );
}

export interface SuspendDialogProps {
  school: SchoolDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuspended: () => void;
}

/** Screen 02/15. The form starts fresh each time it opens. */
export function SuspendDialog({ school, open, onOpenChange, onSuspended }: SuspendDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`Suspend ${school.name}?`} size="md">
        <SuspendForm
          school={school}
          onDone={() => {
            onOpenChange(false);
            onSuspended();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
