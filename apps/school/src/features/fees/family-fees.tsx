"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { cedis, longDate, toAmount } from "@/lib/format";

import { useChildrenFees, useInvoice, type Invoice } from "./api";
import { INVOICE_STATUS, methodLine } from "./fees";
import { PaymentReturn, PayOnline } from "./pay-online";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const PDF = "application/pdf, application/json";

function useDownload() {
  const [problem, setProblem] = useState<string | null>(null);
  const get = (path: string, name: string) => {
    setProblem(null);
    downloadFile(path, undefined, name, PDF).catch((failure: unknown) =>
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR),
    );
  };
  return { problem, get };
}

/** Parents and students: each child's balance, invoices and receipts. */
export function FamilyFees() {
  const children = useChildrenFees();
  const { problem, get } = useDownload();
  return (
    <>
      <PageHeader title="Fees" description="Invoices and receipts for each child." />
      <RequiresAccess module="fees">
        {children.isPending ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : children.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the fees">
            {children.error.message}
          </Alert>
        ) : children.data.length === 0 ? (
          <p className={`${card} text-center font-sans text-body-sm text-muted`}>
            No fees to show yet.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {problem && (
              <Alert tone="danger" role="alert">
                {problem}
              </Alert>
            )}
            {children.data.map((child) => (
              <section key={child.id} aria-labelledby={`child-${child.id}`} className={card}>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 id={`child-${child.id}`} className="me-auto font-display text-title text-ink">
                    {child.full_name}
                  </h2>
                  <p className="font-sans text-body text-ink">
                    Balance{" "}
                    <span
                      className={`font-bold ${toAmount(child.balance) > 0 ? "text-danger-ink" : "text-success-ink"}`}
                    >
                      {cedis(child.balance)}
                    </span>
                  </p>
                </div>
                {child.invoices.length === 0 ? (
                  <p className="mt-3 font-sans text-body-sm text-muted">No invoices yet.</p>
                ) : (
                  <ul className="mt-4 flex flex-col">
                    {child.invoices.map((invoice) => (
                      <li
                        key={invoice.id}
                        className="flex flex-wrap items-center gap-3 border-b border-line py-3 font-sans last:border-0"
                      >
                        <Link
                          href={`/parent/fees/${invoice.id}`}
                          className="flex min-w-0 flex-1 flex-col hover:underline"
                        >
                          <span className="text-body font-bold text-ink">{`${invoice.term.name} · ${invoice.number}`}</span>
                          <span className="text-body-sm text-ink-soft">
                            {`${cedis(invoice.total)} billed · ${cedis(invoice.paid)} paid${invoice.due_on ? ` · due ${longDate(invoice.due_on)}` : ""}`}
                          </span>
                        </Link>
                        <Badge tone={INVOICE_STATUS[invoice.status] ?? "neutral"}>
                          {invoice.status_label || invoice.status}
                        </Badge>
                        <span className="w-28 text-right text-body font-bold text-ink">
                          {cedis(invoice.balance)}
                        </span>
                        {child.pay_online && toAmount(invoice.balance) > 0 && (
                          <Button size="sm" asChild>
                            <Link
                              href={`/parent/fees/${invoice.id}#pay-heading`}
                              aria-label={`Pay ${invoice.number} online`}
                            >
                              Pay
                            </Link>
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {child.payments.length > 0 && (
                  <>
                    <h3 className="mt-5 font-sans text-label font-bold text-ink-soft">Receipts</h3>
                    <ul className="mt-2 flex flex-col">
                      {child.payments.map((payment) => (
                        <li
                          key={payment.id}
                          className="flex flex-wrap items-center gap-3 border-b border-line py-2 font-sans text-body-sm last:border-0"
                        >
                          <span className="min-w-0 flex-1 text-ink">
                            {`${longDate(payment.paid_on)} · ${cedis(payment.amount)} · ${methodLine(payment)}`}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              get(
                                `v1/fees/payments/${payment.id}/receipt/`,
                                `${payment.receipt_number}.pdf`,
                              )
                            }
                          >
                            <Download aria-hidden="true" /> {payment.receipt_number}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            ))}
            <p className="font-sans text-caption text-muted">
              {children.data.some((child) => child.pay_online)
                ? "Pay an invoice online by Mobile Money or card, or at the school’s office."
                : "Pay at the school’s office or as the school tells you. The school hasn’t set up online payment yet."}
            </p>
          </div>
        )}
      </RequiresAccess>
    </>
  );
}

function ParentInvoice({ invoice }: { invoice: Invoice }) {
  const { problem, get } = useDownload();
  const recorded = invoice.payments.filter((payment) => payment.state === "recorded");
  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={INVOICE_STATUS[invoice.status] ?? "neutral"}>
          {invoice.status_label || invoice.status}
        </Badge>
        <span className="font-sans text-body-sm text-ink-soft">
          {[
            invoice.class_name,
            invoice.term.name,
            invoice.due_on ? `Due ${longDate(invoice.due_on)}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <Button
          variant="outline"
          className="ms-auto"
          onClick={() => get(`v1/fees/invoices/${invoice.id}/pdf/`, `${invoice.number}.pdf`)}
        >
          <Download aria-hidden="true" /> Download invoice
        </Button>
      </div>
      <section aria-labelledby="bill-heading" className={card}>
        <h2 id="bill-heading" className="font-display text-title text-ink">
          What’s billed
        </h2>
        <dl className="mt-4 flex flex-col font-sans">
          {invoice.lines.map((line, index) => (
            <div
              key={`${line.description}-${index}`}
              className="flex justify-between gap-4 border-b border-line py-2 text-body-sm"
            >
              <dt className="text-ink">{line.description}</dt>
              <dd className="text-ink tabular-nums">{cedis(line.amount)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 py-2 text-body font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{cedis(invoice.total)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 text-body-sm">
            <dt>Paid</dt>
            <dd className="tabular-nums">{cedis(invoice.paid)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 text-body font-bold">
            <dt>Balance</dt>
            <dd className="tabular-nums">{cedis(invoice.balance)}</dd>
          </div>
        </dl>
        {invoice.plan && (
          <p className="mt-3 font-sans text-body-sm text-ink-soft">
            {`Payment plan: ${invoice.plan.instalments.map((step) => `${cedis(step.amount)} by ${longDate(step.due_on)}`).join("; ")}.`}
          </p>
        )}
      </section>
      <PayOnline invoiceId={invoice.id} balance={invoice.balance} />
      <section aria-labelledby="receipts-heading" className={card}>
        <h2 id="receipts-heading" className="font-display text-title text-ink">
          Receipts
        </h2>
        {recorded.length === 0 ? (
          <p className="mt-3 font-sans text-body-sm text-muted">No payments yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {recorded.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center gap-3 border-b border-line py-2 font-sans text-body-sm last:border-0"
              >
                <span className="min-w-0 flex-1 text-ink">{`${longDate(payment.paid_on)} · ${cedis(payment.amount)} · ${methodLine(payment)}`}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    get(`v1/fees/payments/${payment.id}/receipt/`, `${payment.receipt_number}.pdf`)
                  }
                >
                  <Download aria-hidden="true" /> {payment.receipt_number}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** One invoice for a parent (`/parent/fees/<invoice>`, where the API's fee messages link). */
export function ParentInvoicePage({ id }: { id: string }) {
  const invoice = useInvoice(id);
  const reference = useSearchParams().get("checkout") ?? "";
  const data = invoice.data;
  return (
    <>
      <PageHeader
        eyebrow="Fees"
        title={data ? `${data.student.full_name} · ${data.number}` : "Invoice"}
      />
      <RequiresAccess module="fees">
        <div className="flex flex-col gap-5">
          <Link
            href="/fees"
            className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> All fees
          </Link>
          {reference && <PaymentReturn reference={reference} />}
          {invoice.isPending ? (
            <Skeleton className="h-80 rounded-2xl" />
          ) : invoice.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t open this invoice">
              {invoice.error.message}
            </Alert>
          ) : (
            <ParentInvoice invoice={invoice.data} />
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
