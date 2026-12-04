"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Field } from "@repo/ui/field";
import { Textarea } from "@repo/ui/textarea";
import { Download, Ellipsis, Printer, RotateCcw, Send } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { cedis } from "@/lib/format";

import { useResendReceipt, useReversePayment, type Payment } from "./api";

const PDF = "application/pdf, application/json";
const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function ReverseDialog({
  payment,
  open,
  onOpenChange,
  onDone,
}: {
  payment: Payment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const reverse = useReversePayment();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reverse.reset();
          setReason("");
          setError(undefined);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title={`Reverse ${payment.receipt_number}?`}
        description={`${cedis(payment.amount)} goes back onto the invoice’s balance. The payment stays on record as reversed.`}
      >
        <DialogBody>
          {reverse.isError && (
            <Alert tone="danger" role="alert">
              {message(reverse.error)}
            </Alert>
          )}
          <Field
            id={`reverse-${payment.id}`}
            label="Reason"
            required
            error={error}
            hint="For example, a bounced cheque or a payment recorded twice."
          >
            {(props) => (
              <Textarea
                {...props}
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setError(undefined);
                }}
              />
            )}
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={reverse.isPending}
            loadingText="Reversing…"
            onClick={() => {
              if (!reason.trim()) {
                setError("Say why it’s reversed.");
                return;
              }
              reverse.mutate(
                { id: payment.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    onDone(`${payment.receipt_number} is reversed.`);
                    onOpenChange(false);
                  },
                },
              );
            }}
          >
            Reverse payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A payment's receipt (download, print, send again) and, for recorded ones, Reverse. */
export function PaymentActions({
  payment,
  onDone,
}: {
  payment: Payment;
  onDone: (text: string) => void;
}) {
  const { can } = useSession();
  const resend = useResendReceipt();
  const [reversing, setReversing] = useState(false);
  const path = `v1/fees/payments/${payment.id}/receipt/`;
  const recorded = payment.state === "recorded";

  function fail(failure: unknown) {
    onDone(`Couldn’t do that: ${message(failure)}`);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
          <Ellipsis aria-hidden="true" className="size-5" />
          <span className="sr-only">{`Receipt ${payment.receipt_number}`}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onSelect={() =>
              void downloadFile(path, undefined, `${payment.receipt_number}.pdf`, PDF).catch(fail)
            }
          >
            <Download aria-hidden="true" /> Download receipt
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void openFile(path, undefined, PDF).catch(fail)}>
            <Printer aria-hidden="true" /> Print receipt
          </DropdownMenuItem>
          {recorded && can("fees", "create") && (
            <DropdownMenuItem
              onSelect={() =>
                resend.mutate(payment.id, {
                  onSuccess: (told) =>
                    onDone(
                      told.sms + told.email + told.app > 0
                        ? `Receipt ${payment.receipt_number} sent again.`
                        : "Nothing was sent. Check the guardian’s phone and email, and the Payment received template.",
                    ),
                  onError: fail,
                })
              }
            >
              <Send aria-hidden="true" /> Send receipt again
            </DropdownMenuItem>
          )}
          {recorded && can("fees", "delete") && (
            <DropdownMenuItem tone="danger" onSelect={() => setReversing(true)}>
              <RotateCcw aria-hidden="true" /> Reverse payment
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ReverseDialog
        payment={payment}
        open={reversing}
        onOpenChange={setReversing}
        onDone={onDone}
      />
    </>
  );
}
