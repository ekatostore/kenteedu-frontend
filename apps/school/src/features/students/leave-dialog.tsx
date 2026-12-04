"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Textarea } from "@repo/ui/textarea";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { useLeave, useRestore } from "./api";
import { LEAVING_REASONS, validateLeave, type FormErrors, type LeaveValues } from "./student-form";

export interface LeavingStudent {
  id: string;
  full_name: string;
  admission_number: string;
  class_name: string;
}

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function LeaveForm({
  student,
  onDone,
}: {
  student: LeavingStudent;
  onDone: (message: string) => void;
}) {
  const leave = useLeave(student.id);
  const [values, setValues] = useState<LeaveValues>(() => ({
    reason: "transfer",
    last_day: today(),
    new_school: "",
    note: "",
  }));
  const [errors, setErrors] = useState<FormErrors>({});

  const set = (field: keyof LeaveValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateLeave(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    leave.mutate(
      { ...values, new_school: values.new_school.trim(), note: values.note.trim() },
      {
        onSuccess: (result) =>
          onDone(
            `${student.full_name} is now ${result.status_label.toLowerCase() || "marked as left"}.`,
          ),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: FormErrors = {};
          for (const field of ["reason", "last_day", "new_school", "note"]) {
            const message = failure.fieldErrors[field]?.[0];
            if (message) fields[field] = message;
          }
          setErrors(fields);
        },
      },
    );
  }

  const transfer = values.reason === "transfer";
  const fieldErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        <div className="flex items-center gap-3 font-sans">
          <Avatar name={student.full_name} colorKey={student.id} />
          <div>
            <p className="text-body font-bold text-ink">{student.full_name}</p>
            <p className="text-caption text-muted">
              {[student.admission_number, student.class_name].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        {leave.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {leave.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <FieldSet legend="Reason" required error={errors.reason}>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-body-sm text-ink">
            {LEAVING_REASONS.map((reason) => (
              <label key={reason.value} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="leave-reason"
                  value={reason.value}
                  checked={values.reason === reason.value}
                  onChange={() => set("reason", reason.value)}
                  className="size-5 accent-success"
                />
                {reason.label}
              </label>
            ))}
          </div>
        </FieldSet>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="New school"
            required={transfer}
            optional={!transfer}
            error={errors.new_school}
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={values.new_school}
                onChange={(event) => set("new_school", event.target.value)}
              />
            )}
          </Field>
          <Field label="Last day" required error={errors.last_day}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.last_day}
                onChange={(event) => set("last_day", event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label="Note" optional error={errors.note}>
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              value={values.note}
              onChange={(event) => set("note", event.target.value)}
            />
          )}
        </Field>
        <Alert tone="info">
          {`The record is kept (status “${transfer ? "Transferred" : "Withdrawn"}”) and can be restored. Guardians lose portal access after the last day unless another child is still at the school.`}
        </Alert>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={leave.isPending} loadingText="Saving…">
          {transfer ? "Confirm transfer" : "Confirm withdrawal"}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Transfer or withdraw student (05/09). */
export function LeaveDialog({
  student,
  onOpenChange,
  onDone,
}: {
  student: LeavingStudent | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={student !== null} onOpenChange={onOpenChange}>
      <DialogContent size="md" title="Transfer or withdraw student" aria-describedby={undefined}>
        {student && (
          <LeaveForm
            key={student.id}
            student={student}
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

/** Restore a student who left: active again, back in this year's class. */
export function RestoreDialog({
  student,
  onOpenChange,
  onDone,
}: {
  student: LeavingStudent | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  return (
    <Dialog open={student !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={student ? `Restore ${student.full_name}?` : "Restore student?"}
        description="They become an active student again, back in the class they were in this year. Invite their guardians to the portal again if they need it."
      >
        {student && (
          <RestoreForm
            key={student.id}
            student={student}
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

function RestoreForm({
  student,
  onDone,
}: {
  student: LeavingStudent;
  onDone: (message: string) => void;
}) {
  const restore = useRestore(student.id);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        restore.mutate(undefined, {
          onSuccess: () => onDone(`${student.full_name} is active again.`),
        });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      {restore.isError && (
        <DialogBody>
          <Alert tone="danger" role="alert">
            {restore.error.message || FALLBACK_ERROR}
          </Alert>
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={restore.isPending} loadingText="Restoring…">
          Restore
        </Button>
      </DialogFooter>
    </form>
  );
}
