"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { useMutation } from "@tanstack/react-query";
import { Paperclip, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { downloadFile } from "@/lib/download";
import { cedis, dayMonth, parseDay } from "@/lib/format";

import { PAGE_SIZE, proofPath, usePayments, type Payment } from "./api";
import { BillingShell } from "./billing-shell";
import { invoicePath } from "./create-invoice-dialog";
import { ReversePaymentDialog } from "./reverse-payment-dialog";
import { METHODS, NETWORKS } from "./statuses";
import { useListFilters } from "./use-list-filters";

/** "MTN · 0241234567 · REF123", whichever parts there are. */
export function paymentDetail(payment: Payment): string {
  const network =
    NETWORKS.find((option) => option.code === payment.network)?.label ?? payment.network;
  return [payment.method_label, network, payment.reference].filter(Boolean).join(" · ");
}

export function ProofButton({ payment }: { payment: Payment }) {
  const download = useMutation({
    mutationFn: () =>
      downloadFile(
        proofPath(payment.id),
        undefined,
        `proof-${payment.receipt_number || payment.id}`,
      ),
  });
  if (!payment.has_proof) return null;
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-success"
        loading={download.isPending}
        loadingText="Downloading…"
        onClick={() => download.mutate()}
      >
        <Paperclip aria-hidden="true" /> Proof
        <span className="sr-only">{` for ${payment.receipt_number || payment.invoice}`}</span>
      </Button>
      {download.isError && (
        <span role="alert" className="block text-caption text-danger">
          {download.error.message}
        </span>
      )}
    </>
  );
}

function PaymentsTable({
  rows,
  onReverse,
}: {
  rows: Payment[];
  onReverse: ((payment: Payment) => void) | null;
}) {
  const th = "px-3 py-3 font-bold";
  const td = "px-3 py-4 align-middle text-body-sm text-ink";
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[64rem] border-collapse text-left font-sans">
        <caption className="sr-only">Payments from schools</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              Receipt
            </th>
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Invoice
            </th>
            <th scope="col" className={`${th} text-right`}>
              Amount
            </th>
            <th scope="col" className={th}>
              Received
            </th>
            <th scope="col" className={th}>
              How
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((payment) => (
            <tr key={payment.id} className="border-b border-line last:border-0">
              <td className={`${td} font-semibold`}>{payment.receipt_number || "—"}</td>
              <td className={td}>
                <Link
                  href={`/schools/${payment.school.id}`}
                  className="font-bold underline-offset-2 hover:underline"
                >
                  {payment.school.name}
                </Link>
              </td>
              <td className={td}>
                <Link
                  href={invoicePath(payment.invoice)}
                  className="text-success underline-offset-2 hover:underline"
                >
                  {payment.invoice}
                </Link>
              </td>
              <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                {cedis(payment.amount)}
              </td>
              <td className={`${td} whitespace-nowrap`}>
                {dayMonth(parseDay(payment.received_on))}
              </td>
              <td className={td}>
                {paymentDetail(payment)}
                <span className="block text-caption text-muted">
                  {payment.source === "paystack"
                    ? "Paystack"
                    : payment.recorded_by || payment.source_label}
                </span>
              </td>
              <td className={td}>
                <Badge tone={payment.state === "reversed" ? "danger" : "success"}>
                  {payment.state === "reversed" ? "Reversed" : "Recorded"}
                </Badge>
                {payment.state === "reversed" && payment.reverse_reason && (
                  <span className="mt-1 block text-caption text-muted">
                    {payment.reverse_reason}
                  </span>
                )}
              </td>
              <td className={`${td} text-right whitespace-nowrap`}>
                <ProofButton payment={payment} />
                {onReverse && payment.state === "recorded" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => onReverse(payment)}
                  >
                    Reverse
                    <span className="sr-only">{` ${payment.receipt_number || payment.invoice}`}</span>
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Payments() {
  const { can } = useSession();
  const { filters, update, q, setQ } = useListFilters();
  const payments = usePayments(filters);
  const [reversing, setReversing] = useState<Payment | null>(null);

  return (
    <BillingShell>
      <Card className="flex flex-col gap-5" aria-label="Payments">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="pay-search" className="sr-only">
              Search receipt, reference, invoice or school
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="pay-search"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Receipt, reference, invoice or school"
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="pay-method" className="font-sans text-label text-muted">
              Method
            </label>
            <NativeSelect
              id="pay-method"
              value={filters.method ?? ""}
              onChange={(event) => update({ method: event.target.value })}
              wrapperClassName="w-48"
            >
              <option value="">All</option>
              {METHODS.map((method) => (
                <option key={method.code} value={method.code}>
                  {method.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="pay-state" className="font-sans text-label text-muted">
              Status
            </label>
            <NativeSelect
              id="pay-state"
              value={filters.status}
              onChange={(event) => update({ status: event.target.value })}
              wrapperClassName="w-40"
            >
              <option value="">All</option>
              <option value="recorded">Recorded</option>
              <option value="reversed">Reversed</option>
            </NativeSelect>
          </div>
        </div>

        {payments.isPending && (
          <div role="status" aria-label="Loading payments" className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-14 rounded-lg" />
            ))}
          </div>
        )}
        {payments.isError && (
          <Alert tone="danger" role="alert" title="We couldn’t load the payments">
            {payments.error.message}
          </Alert>
        )}
        {payments.data &&
          (payments.data.results.length > 0 ? (
            <div aria-busy={payments.isPlaceholderData || undefined}>
              <PaymentsTable
                rows={payments.data.results}
                onReverse={can("billing.manage") ? setReversing : null}
              />
            </div>
          ) : (
            <p className="py-8 text-center font-sans text-body-sm text-muted">No payments match.</p>
          ))}
        {payments.data && payments.data.count > 0 && (
          <Pagination
            page={payments.data.page}
            pageSize={payments.data.page_size || PAGE_SIZE}
            count={payments.data.count}
            totalPages={payments.data.total_pages}
            noun={payments.data.count === 1 ? "payment" : "payments"}
            onPageChange={(page) => update({ page })}
          />
        )}
      </Card>
      <ReversePaymentDialog
        payment={reversing}
        onOpenChange={(open) => !open && setReversing(null)}
      />
    </BillingShell>
  );
}

/** Screen 02/08, Payments tab: recorded by staff or paid through Paystack. */
export function PaymentsPage() {
  return (
    <RequiresPermission permission="billing.view" title="Subscriptions & invoices">
      <Payments />
    </RequiresPermission>
  );
}
