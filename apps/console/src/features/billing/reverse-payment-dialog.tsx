"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Textarea } from "@repo/ui/textarea";
import { useState, type FormEvent } from "react";

import { cedis } from "@/lib/format";

import { useReversePayment, type Payment } from "./api";

function ReverseForm({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const reverse = useReversePayment(payment.invoice);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      setProblem("Say why it’s reversed, e.g. “bounced cheque”.");
      return;
    }
    setProblem(null);
    reverse.mutate({ id: payment.id, reason: reason.trim() }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {reverse.isError && (
          <Alert tone="danger" role="alert">
            {reverse.error.message}
          </Alert>
        )}
        <Field label="Reason" required error={problem ?? undefined}>
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              maxLength={300}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={reverse.isPending} loadingText="Reversing…">
          Reverse payment
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Payments are reversed, never deleted: the invoice's balance goes back up. */
export function ReversePaymentDialog({
  payment,
  onOpenChange,
}: {
  payment: Payment | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={payment !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title="Reverse this payment?"
        description={
          payment
            ? `${cedis(payment.amount)} on ${payment.invoice}${payment.receipt_number ? ` (receipt ${payment.receipt_number})` : ""}. The invoice’s balance goes back up; the payment stays in the records as reversed.`
            : undefined
        }
      >
        {payment && <ReverseForm payment={payment} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
