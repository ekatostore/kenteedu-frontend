"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { KenteStripe } from "@repo/ui/kente-stripe";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Check, Download, Send, Upload, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { downloadFile } from "@/lib/download";
import { cedis, count, dayMonth, longDate, parseDay } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import {
  pdfPath,
  useInvoice,
  useRecordPayment,
  useRemind,
  useVoidInvoice,
  type InvoiceDetail,
  type Payment,
} from "./api";
import { paymentDetail, ProofButton } from "./payments-page";
import {
  paymentDefaults,
  paymentInput,
  validatePayment,
  type PaymentErrors,
  type PaymentValues,
} from "./payment-form";
import { ReversePaymentDialog } from "./reverse-payment-dialog";
import { invoiceTone, METHODS, needsReference, NETWORKS } from "./statuses";

function fullDay(value: string | null): string {
  return value ? longDate(parseDay(value)).replace(/^\w+ /, "") : "—";
}

function billedToName(invoice: InvoiceDetail): string {
  const name = invoice.billed_to.name;
  return typeof name === "string" && name ? name : invoice.school.name;
}

function InvoiceDocument({ invoice }: { invoice: InvoiceDetail }) {
  const credit = Number(invoice.credit);
  const tax = Number(invoice.tax);
  return (
    <section
      aria-labelledby="invoice-doc-title"
      className="overflow-hidden rounded-2xl border border-line bg-surface-raised"
    >
      <KenteStripe size="sm" />
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-11 items-center justify-center rounded-lg bg-accent font-display text-title font-bold text-ink"
            >
              K
            </span>
            <p className="font-display text-title text-ink">KenteEdu</p>
          </div>
          <div className="flex flex-col items-end gap-1.5 text-right">
            <h2 id="invoice-doc-title" className="text-display-md text-ink">
              Invoice {invoice.number}
            </h2>
            <Badge tone={invoiceTone(invoice.status)}>
              {invoice.status_label}
              {invoice.status_detail ? ` · ${invoice.status_detail}` : ""}
            </Badge>
          </div>
        </div>

        <dl className="grid gap-x-6 gap-y-4 font-sans sm:grid-cols-3">
          {(
            [
              ["Billed to", billedToName(invoice)],
              ["Tenant", invoice.tenant],
              ["Issued", fullDay(invoice.issued_on)],
              ["Due", fullDay(invoice.due_on)],
              ["Plan", invoice.plan?.label ?? "—"],
              ["Period", invoice.period || "—"],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-caption text-muted">{label}</dt>
              <dd className="text-body-sm font-semibold break-words text-ink">{value || "—"}</dd>
            </div>
          ))}
        </dl>

        <div className="relative -mx-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left font-sans">
            <caption className="sr-only">Invoice lines</caption>
            <thead>
              <tr className="border-b border-line text-micro font-bold tracking-[0.08em] text-muted uppercase">
                <th scope="col" className="px-2 py-3">
                  Description
                </th>
                <th scope="col" className="px-2 py-3 text-right">
                  Qty
                </th>
                <th scope="col" className="px-2 py-3 text-right">
                  Unit price
                </th>
                <th scope="col" className="px-2 py-3 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line, index) => (
                <tr key={index} className="border-b border-line last:border-0">
                  <td className="px-2 py-3 text-body-sm font-semibold text-ink">
                    {line.description}
                  </td>
                  <td className="px-2 py-3 text-right text-body-sm tabular-nums">
                    {count(line.quantity)}
                  </td>
                  <td className="px-2 py-3 text-right text-body-sm whitespace-nowrap tabular-nums">
                    {cedis(line.unit_price)}
                  </td>
                  <td className="px-2 py-3 text-right text-body-sm font-bold whitespace-nowrap tabular-nums">
                    {cedis(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto flex w-full max-w-xs flex-col gap-1.5 font-sans text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{cedis(invoice.subtotal)}</dd>
          </div>
          {tax > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Tax</dt>
              <dd className="tabular-nums">{cedis(invoice.tax)}</dd>
            </div>
          )}
          {credit > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Credit</dt>
              <dd className="tabular-nums">−{cedis(invoice.credit)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Paid</dt>
            <dd className="tabular-nums">{cedis(invoice.paid)}</dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-2">
            <dt className="font-bold text-ink">Balance due</dt>
            <dd className="font-display text-display-md text-ink tabular-nums">
              {cedis(invoice.balance)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function RecordPayment({ invoice }: { invoice: InvoiceDetail }) {
  const record = useRecordPayment(invoice.number);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [values, setValues] = useState<PaymentValues>(() => paymentDefaults(invoice));
  const [errors, setErrors] = useState<PaymentErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const set = <K extends keyof PaymentValues>(key: K, value: PaymentValues[K]) => {
    setDone(null);
    setValues((current) => ({ ...current, [key]: value }));
  };
  const held = invoice.school_held;

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validatePayment(values, today, invoice.balance);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    record.mutate(paymentInput(values), {
      onSuccess: (result) => {
        setValues(paymentDefaults(result.invoice));
        setDone(
          `${cedis(result.payment.amount)} recorded${result.payment.receipt_number ? ` (receipt ${result.payment.receipt_number})` : ""}.`,
        );
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setProblem(FALLBACK_ERROR);
          return;
        }
        const fields: PaymentErrors = {};
        for (const key of [
          "amount",
          "received_on",
          "method",
          "network",
          "reference",
          "note",
          "proof",
        ] as const) {
          const message = error.fieldErrors[key]?.[0];
          if (message) fields[key] = message;
        }
        setErrors(fields);
        if (Object.keys(fields).length === 0) setProblem(error.message || FALLBACK_ERROR);
      },
    });
  }

  return (
    <Card aria-labelledby="record-heading">
      <CardHeader>
        <CardTitle id="record-heading">Record a payment</CardTitle>
      </CardHeader>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        {done && (
          <Alert tone="success" role="status">
            {done}
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (GH₵)" required error={errors.amount}>
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                value={values.amount}
                onChange={(event) => set("amount", event.target.value)}
              />
            )}
          </Field>
          <Field label="Date received" required error={errors.received_on}>
            {(control) => (
              <Input
                {...control}
                type="date"
                max={today}
                value={values.received_on}
                onChange={(event) => set("received_on", event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label="Method" required error={errors.method}>
          {(control) => (
            <NativeSelect
              {...control}
              value={values.method}
              onChange={(event) => set("method", event.target.value)}
            >
              {METHODS.map((method) => (
                <option key={method.code} value={method.code}>
                  {method.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        {values.method === "momo" && (
          <Field label="Network" required error={errors.network}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.network}
                onChange={(event) => set("network", event.target.value)}
              >
                <option value="" disabled>
                  Choose the network
                </option>
                {NETWORKS.map((network) => (
                  <option key={network.code} value={network.code}>
                    {network.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        <Field
          label="Reference"
          required={needsReference(values.method)}
          optional={!needsReference(values.method)}
          error={errors.reference}
          hint={values.method === "momo" ? "The transaction ID on the MoMo message." : undefined}
        >
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              spellCheck={false}
              value={values.reference}
              onChange={(event) => set("reference", event.target.value)}
            />
          )}
        </Field>
        <Field label="Note" optional error={errors.note}>
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              maxLength={300}
              value={values.note}
              onChange={(event) => set("note", event.target.value)}
            />
          )}
        </Field>

        <div className="flex flex-col gap-3 rounded-xl border border-dashed border-accent-line bg-surface-subtle p-4 font-sans">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"
            >
              <Upload className="size-5" />
            </span>
            <div>
              <p className="text-body-sm font-bold text-ink">Attach proof of payment</p>
              <p className="text-caption text-muted">
                Bank slip or screenshot · PDF, PNG or JPEG up to 5 MB
              </p>
            </div>
          </div>
          {values.proof ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-raised px-3 py-2">
              <p className="min-w-0 truncate text-body-sm text-ink">{values.proof.name}</p>
              <Button variant="ghost" size="sm" onClick={() => set("proof", null)}>
                <X aria-hidden="true" /> Remove
              </Button>
            </div>
          ) : (
            <label className="hover-tint inline-flex min-h-10 cursor-pointer items-center self-start rounded-md border border-field bg-surface-raised px-3.5 text-label font-bold text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success">
              Browse files
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                className="sr-only"
                onChange={(event) => set("proof", event.target.files?.[0] ?? null)}
              />
            </label>
          )}
          {errors.proof && <p className="text-caption font-semibold text-danger">{errors.proof}</p>}
        </div>

        {held && (
          <Checkbox
            label={`Restore full access now (the school is ${held === "lock" ? "locked" : "read-only"})`}
            description="Paying the whole balance restores access by itself."
            checked={values.restore_access}
            onChange={(event) => set("restore_access", event.target.checked)}
          />
        )}
        <Checkbox
          label="Email the receipt to the school’s billing contact"
          description={invoice.record_defaults.email || "There’s no billing email for this school."}
          checked={values.email_receipt}
          disabled={!invoice.record_defaults.email}
          onChange={(event) => set("email_receipt", event.target.checked)}
        />
        <Button
          type="submit"
          className="self-start"
          loading={record.isPending}
          loadingText="Recording…"
        >
          <Check aria-hidden="true" /> Record payment
        </Button>
      </form>
    </Card>
  );
}

function VoidDialog({
  invoice,
  open,
  onOpenChange,
}: {
  invoice: InvoiceDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const voidInvoice = useVoidInvoice(invoice.number);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setReason("");
          setProblem(null);
          voidInvoice.reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        size="sm"
        title={`Void ${invoice.number}?`}
        description="It stays in the records, marked void, and nothing more is owed on it. Only invoices with no payments can be voided."
      >
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim().length < 3) {
              setProblem("Say why it’s voided.");
              return;
            }
            setProblem(null);
            voidInvoice.mutate(reason.trim(), { onSuccess: () => onOpenChange(false) });
          }}
        >
          <DialogBody>
            {voidInvoice.isError && (
              <Alert tone="danger" role="alert">
                {voidInvoice.error.message}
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
            <Button
              type="submit"
              variant="danger"
              loading={voidInvoice.isPending}
              loadingText="Voiding…"
            >
              Void invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PaymentsCard({
  invoice,
  onReverse,
}: {
  invoice: InvoiceDetail;
  onReverse: ((p: Payment) => void) | null;
}) {
  if (invoice.payments.length === 0) return null;
  return (
    <Card aria-labelledby="invoice-payments-heading">
      <CardHeader>
        <CardTitle id="invoice-payments-heading">Payments</CardTitle>
      </CardHeader>
      <ul className="flex flex-col">
        {invoice.payments.map((payment) => (
          <li
            key={payment.id}
            className="flex flex-wrap items-center gap-3 border-b border-line py-3 font-sans last:border-0"
          >
            <div className="min-w-0 flex-1">
              <p className="text-body-sm font-bold text-ink">
                {cedis(payment.amount)} · {dayMonth(parseDay(payment.received_on))}
                {payment.receipt_number && (
                  <span className="font-normal text-muted"> · {payment.receipt_number}</span>
                )}
              </p>
              <p className="text-caption text-muted">{paymentDetail(payment)}</p>
            </div>
            {payment.state === "reversed" ? (
              <Badge tone="danger">Reversed</Badge>
            ) : (
              <Badge tone="success">Recorded</Badge>
            )}
            <ProofButton payment={payment} />
            {onReverse && payment.state === "recorded" && (
              <Button
                variant="ghost"
                size="sm"
                className="text-danger"
                onClick={() => onReverse(payment)}
              >
                Reverse
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function InvoiceView({ number }: { number: string }) {
  const { can } = useSession();
  const manage = can("billing.manage");
  const invoice = useInvoice(number);
  const remind = useRemind(number);
  const [voiding, setVoiding] = useState(false);
  const [reversing, setReversing] = useState<Payment | null>(null);
  const pdf = useMutation({
    mutationFn: () => downloadFile(pdfPath(number), undefined, `${number}.pdf`),
  });

  if (invoice.isPending) {
    return (
      <div
        role="status"
        aria-label="Loading the invoice"
        className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      >
        <Skeleton className="h-[32rem] rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (invoice.isError) {
    const missing = invoice.error instanceof ApiError && invoice.error.status === 404;
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <Alert
          tone="danger"
          role="alert"
          title={missing ? "That invoice doesn’t exist" : "We couldn’t load the invoice"}
        >
          {missing ? "Find it in the invoices list instead." : invoice.error.message}
        </Alert>
        <Button asChild variant="outline" className="self-start">
          <Link href="/billing/invoices">All invoices</Link>
        </Button>
      </div>
    );
  }

  const data = invoice.data;
  const open = data.status !== "void";
  const owed = open && Number(data.balance) > 0 && data.kind !== "trial";
  const canVoid = open && Number(data.paid) === 0;

  return (
    <>
      <Link
        href="/billing/invoices"
        className="mb-5 inline-flex min-h-11 items-center gap-2 font-sans text-body-sm font-bold text-success"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> Invoices
      </Link>
      <PageHeader
        eyebrow={`Billing / Invoices / ${data.number}`}
        title={`Invoice ${data.number}`}
        description={
          <>
            <Link
              href={`/schools/${data.school.id}`}
              className="underline-offset-2 hover:underline"
            >
              {data.school.name}
            </Link>
            {data.plan ? ` · ${data.plan.label}` : ""}
          </>
        }
        actions={
          <>
            {manage && owed && (
              <Button
                variant="outline"
                loading={remind.isPending}
                loadingText="Sending…"
                onClick={() => remind.mutate()}
              >
                <Send aria-hidden="true" /> Send reminder
              </Button>
            )}
            <Button
              variant="outline"
              loading={pdf.isPending}
              loadingText="Downloading…"
              onClick={() => pdf.mutate()}
            >
              <Download aria-hidden="true" /> Download PDF
            </Button>
            {manage && canVoid && (
              <Button variant="outline" className="text-danger" onClick={() => setVoiding(true)}>
                Void
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-6">
        {remind.isSuccess && (
          <Alert tone="success" role="status">
            Reminder sent by SMS and email.
          </Alert>
        )}
        {(remind.isError || pdf.isError) && (
          <Alert tone="danger" role="alert">
            {(remind.error ?? pdf.error)?.message}
          </Alert>
        )}
        {!open && (
          <Alert tone="warning" title="This invoice is void">
            {data.void_reason}
            {data.replaced_by && (
              <>
                {" "}
                Replaced by{" "}
                <Link
                  href={`/billing/invoices/${encodeURIComponent(data.replaced_by)}`}
                  className="font-bold underline"
                >
                  {data.replaced_by}
                </Link>
                .
              </>
            )}
          </Alert>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            <InvoiceDocument invoice={data} />
            <PaymentsCard invoice={data} onReverse={manage ? setReversing : null} />
            <Card aria-labelledby="history-heading">
              <CardHeader>
                <CardTitle id="history-heading">History</CardTitle>
              </CardHeader>
              {data.history.length === 0 ? (
                <p className="font-sans text-body-sm text-muted">Nothing yet.</p>
              ) : (
                <ol className="flex flex-col gap-2 font-sans text-body-sm">
                  {data.history.map((event, index) => (
                    <li
                      key={`${event.occurred_at}-${index}`}
                      className="flex justify-between gap-4"
                    >
                      <span className="text-ink">
                        {event.text}
                        {event.by && <span className="text-muted"> · {event.by}</span>}
                      </span>
                      <time dateTime={event.occurred_at} className="shrink-0 text-muted">
                        {dayMonth(new Date(event.occurred_at))}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
          {manage && owed ? (
            <RecordPayment invoice={data} />
          ) : (
            open && (
              <Card>
                <p className="font-sans text-body-sm text-muted">
                  {Number(data.balance) <= 0
                    ? "Nothing is owed on this invoice."
                    : "Payments are recorded by people with billing access."}
                </p>
              </Card>
            )
          )}
        </div>
      </div>

      <VoidDialog invoice={data} open={voiding} onOpenChange={setVoiding} />
      <ReversePaymentDialog
        payment={reversing}
        onOpenChange={(next) => !next && setReversing(null)}
      />
    </>
  );
}

/** Screen 02/14: one invoice, its history and payments, and Record a payment. */
export function InvoicePage({ number }: { number: string }) {
  return (
    <RequiresPermission permission="billing.view" title="Invoice">
      <InvoiceView number={number} />
    </RequiresPermission>
  );
}
