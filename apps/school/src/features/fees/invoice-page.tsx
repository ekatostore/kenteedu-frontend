"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Textarea } from "@repo/ui/textarea";
import { Ban, CalendarClock, Download, Plus, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { cedis, longDate, stamp, toAmount } from "@/lib/format";

import { useCancelInvoice, useInvoice, useRemindInvoice, type Invoice } from "./api";
import { INVOICE_STATUS, methodLine } from "./fees";
import { FeesFrame } from "./fees-frame";
import { PaymentActions } from "./payment-actions";
import { PlanDialog } from "./plan-dialog";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const PDF = "application/pdf, application/json";
const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function CancelDialog({
  invoice,
  open,
  onOpenChange,
}: {
  invoice: Invoice;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const cancel = useCancelInvoice();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          cancel.reset();
          setReason("");
          setError(undefined);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title={`Cancel ${invoice.number}?`}
        description="Only an invoice with no payments can be cancelled. It stays on record as cancelled."
      >
        <DialogBody>
          {cancel.isError && (
            <Alert tone="danger" role="alert">
              {message(cancel.error)}
            </Alert>
          )}
          <Field
            id="cancel-reason"
            label="Reason"
            required
            error={error}
            hint="Up to 300 characters."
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
            <Button variant="ghost">Keep it</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={cancel.isPending}
            loadingText="Cancelling…"
            onClick={() => {
              if (!reason.trim()) {
                setError("Say why it’s cancelled.");
                return;
              }
              cancel.mutate(
                { id: invoice.id, reason: reason.trim() },
                { onSuccess: () => onOpenChange(false) },
              );
            }}
          >
            Cancel invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ invoice }: { invoice: Invoice }) {
  const { can } = useSession();
  const remind = useRemindInvoice();
  const [cancelling, setCancelling] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const open = invoice.status !== "cancelled" && invoice.status !== "carried";
  const owing = open && toAmount(invoice.balance) > 0;
  const recorded = invoice.payments.filter((payment) => payment.state === "recorded");

  async function pdf() {
    setDownloading(true);
    setProblem(null);
    try {
      await downloadFile(
        `v1/fees/invoices/${invoice.id}/pdf/`,
        undefined,
        `${invoice.number}.pdf`,
        PDF,
      );
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      {(problem || remind.isError) && (
        <Alert tone="danger" role="alert">
          {problem ?? message(remind.error)}
        </Alert>
      )}
      {invoice.online_problems.length > 0 && (
        <Alert tone="warning" title="Money paid online that isn’t on this invoice">
          <ul className="flex flex-col gap-1">
            {invoice.online_problems.map((item) => (
              <li key={item.reference}>
                {`${cedis(item.amount)} on ${longDate(item.created_at)} (Paystack ${item.reference}): ${item.problem}`}
              </li>
            ))}
          </ul>
          <p className="mt-2">
            Record it by hand where it belongs (another invoice, say), or ask KenteEdu support to
            refund it.
          </p>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={INVOICE_STATUS[invoice.status] ?? "neutral"}>
          {invoice.status_label || invoice.status}
        </Badge>
        <span className="font-sans text-body-sm text-ink-soft">
          {[
            invoice.class_name,
            invoice.term.name,
            invoice.issued_on ? `Issued ${longDate(invoice.issued_on)}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <div className="ms-auto flex flex-wrap gap-2">
          <Button
            variant="outline"
            loading={downloading}
            loadingText="Downloading…"
            onClick={() => void pdf()}
          >
            <Download aria-hidden="true" /> Download PDF
          </Button>
          {owing && can("fees", "edit") && (
            <Button
              variant="outline"
              loading={remind.isPending}
              loadingText="Sending…"
              onClick={() =>
                remind.mutate(invoice.id, {
                  onSuccess: (result) =>
                    setNotice(
                      result.sent > 0
                        ? "Reminder sent to the primary guardian by SMS."
                        : "No SMS reminder went out for this invoice.",
                    ),
                })
              }
            >
              <Send aria-hidden="true" /> Send reminder
            </Button>
          )}
          {owing && can("fees", "edit") && (
            <Button variant="outline" onClick={() => setPlanning(true)}>
              <CalendarClock aria-hidden="true" />{" "}
              {invoice.plan ? "Change payment plan" : "Set up payment plan"}
            </Button>
          )}
          {open && recorded.length === 0 && can("fees", "delete") && (
            <Button variant="ghost" className="text-danger-ink" onClick={() => setCancelling(true)}>
              <Ban aria-hidden="true" /> Cancel invoice
            </Button>
          )}
          {owing && can("fees", "create") && (
            <Button asChild>
              <Link href={`/fees/payments/new?invoice=${invoice.id}`}>
                <Plus aria-hidden="true" /> Record payment
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total" value={cedis(invoice.total)} bar="ink" />
        <StatCard label="Paid" value={cedis(invoice.paid)} bar="green" />
        <StatCard
          label="Balance"
          value={cedis(invoice.balance)}
          bar={toAmount(invoice.balance) > 0 ? "red" : "green"}
        />
        <StatCard
          label="Due"
          value={invoice.due_on ? longDate(invoice.due_on) : "—"}
          detail={invoice.status === "overdue" ? `${invoice.days_late} days late` : undefined}
          bar="gold"
        />
      </div>

      {(invoice.carried_to ||
        invoice.carried_from.length > 0 ||
        invoice.plan ||
        invoice.last_reminder) && (
        <Alert tone="info">
          <ul className="flex flex-col gap-1">
            {invoice.carried_to && (
              <li>{`The balance was carried forward to ${invoice.carried_to}.`}</li>
            )}
            {invoice.carried_from.length > 0 && (
              <li>{`Includes the balance carried from ${invoice.carried_from.join(", ")}.`}</li>
            )}
            {invoice.plan && (
              <li>
                {`Payment plan: ${invoice.plan.instalments.map((step) => `${cedis(step.amount)} by ${longDate(step.due_on)}`).join("; ")}.`}
                {invoice.plan.note && ` ${invoice.plan.note}`}
              </li>
            )}
            {invoice.last_reminder && <li>{`Last reminder ${stamp(invoice.last_reminder)}.`}</li>}
          </ul>
        </Alert>
      )}

      <section aria-labelledby="lines-heading" className={card}>
        <h2 id="lines-heading" className="font-display text-title text-ink">
          What’s billed
        </h2>
        <table className="mt-4 w-full border-collapse text-left font-sans">
          <caption className="sr-only">Invoice lines</caption>
          <thead>
            <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
              <th scope="col" className="px-3 py-3 font-bold">
                Item
              </th>
              <th scope="col" className="px-3 py-3 text-right font-bold">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              <tr key={`${line.description}-${index}`} className="border-b border-line">
                <th scope="row" className="px-3 py-3 text-body-sm font-normal text-ink">
                  {line.description}
                </th>
                <td
                  className={`px-3 py-3 text-right text-body-sm tabular-nums ${toAmount(line.amount) < 0 ? "text-success-ink" : "text-ink"}`}
                >
                  {cedis(line.amount)}
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row" className="px-3 py-3 text-body font-bold text-ink">
                Total
              </th>
              <td className="px-3 py-3 text-right text-body font-bold text-ink tabular-nums">
                {cedis(invoice.total)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section aria-labelledby="payments-heading" className={card}>
        <h2 id="payments-heading" className="font-display text-title text-ink">
          Payments
        </h2>
        {invoice.payments.length === 0 ? (
          <p className="mt-3 font-sans text-body-sm text-muted">No payments yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {invoice.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center gap-3 border-b border-line py-3 font-sans last:border-0"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={`text-body font-bold ${payment.state === "reversed" ? "text-muted line-through" : "text-ink"}`}
                  >
                    {`${cedis(payment.amount)} · ${methodLine(payment)}`}
                  </span>
                  <span className="text-body-sm text-ink-soft">
                    {[
                      payment.receipt_number,
                      longDate(payment.paid_on),
                      payment.reference,
                      payment.online
                        ? "paid online"
                        : payment.received_by
                          ? `by ${payment.received_by}`
                          : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {payment.state === "reversed" && (
                    <span className="text-caption text-danger-ink">{`Reversed: ${payment.reverse_reason}`}</span>
                  )}
                </span>
                <PaymentActions payment={payment} onDone={setNotice} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <CancelDialog invoice={invoice} open={cancelling} onOpenChange={setCancelling} />
      <PlanDialog
        invoiceId={planning ? invoice.id : null}
        onOpenChange={setPlanning}
        onDone={setNotice}
      />
    </div>
  );
}

/** One invoice, with its lines and payments (08/12). Where the "Payment received" note links. */
export function InvoicePage({ id }: { id: string }) {
  const invoice = useInvoice(id);
  const data = invoice.data;
  return (
    <FeesFrame
      tab={null}
      eyebrow="Operations / Fees & payments / Invoices"
      title={data ? `${data.number} · ${data.student.full_name}` : "Invoice"}
      description={data?.student.admission_number || undefined}
    >
      {invoice.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : invoice.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t open this invoice">
          {invoice.error.message}
        </Alert>
      ) : (
        <Detail invoice={invoice.data} />
      )}
    </FeesFrame>
  );
}
