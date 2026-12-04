"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Textarea } from "@repo/ui/textarea";
import { useState, type FormEvent } from "react";

import { useTransition, type RequestDetail } from "./api";
import { changeError } from "./owner-stage-card";

const MIN_REASON = 3;

export interface DeclineDialogProps {
  request: RequestDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Declining needs a reason: it's kept on the request and in the audit log. */
export function DeclineDialog({ request, open, onOpenChange }: DeclineDialogProps) {
  const transition = useTransition(request.id);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function close(next: boolean) {
    if (!next) {
      setReason("");
      setProblem(null);
      transition.reset();
    }
    onOpenChange(next);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < MIN_REASON) {
      setProblem("Say why the request is declined.");
      return;
    }
    setProblem(null);
    transition.mutate(
      { to: "declined", expected: request.stage, reason: reason.trim() },
      {
        onSuccess: () => close(false),
        onError: (error) => {
          const field = error instanceof ApiError ? error.fieldErrors.reason?.[0] : undefined;
          if (field || (error instanceof ApiError && error.code === "reason_required")) {
            setProblem(field ?? error.message);
          }
        },
      },
    );
  }

  const otherError = transition.isError && !problem ? changeError(transition.error) : null;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        size="sm"
        title="Decline this request?"
        description={`${request.school_name} (${request.reference}) moves to Declined. You can reopen it later.`}
      >
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            {otherError && (
              <Alert tone="danger" role="alert">
                {otherError}
              </Alert>
            )}
            <Field
              label="Reason"
              required
              error={problem ?? undefined}
              hint="Only the platform team sees this. It isn’t sent to the school."
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={3}
                  maxLength={1000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="e.g. Chose another provider, or not a school"
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              type="submit"
              variant="danger"
              loading={transition.isPending}
              loadingText="Declining…"
            >
              Decline request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
