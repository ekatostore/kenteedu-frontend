"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Download, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { cedis, dayMonth } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { usePayments } from "./api";
import { METHODS, methodLine } from "./fees";
import { FeesFrame } from "./fees-frame";
import { PaymentActions } from "./payment-actions";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";
const control = "flex flex-col gap-1";
const labelClass = "font-sans text-label text-muted";

function Payments() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const get = (key: string) => params.get(key) ?? "";
  const query = {
    method: get("method") || undefined,
    from: get("from") || undefined,
    to: get("to") || undefined,
    state: get("state") || undefined,
    q: get("q") || undefined,
  };
  const list = usePayments({ ...query, page: get("page") || undefined });
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Record<string, string>) => {
      const search = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      const text = search.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback(
    (value: string) => change({ q: value.trim(), page: "" }),
    [change],
  );
  const [typed, setTyped] = useSearchBox(get("q"), applySearch);

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/fees/payments/export/", query, "payments.csv");
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section
      aria-label="Payments"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && (
          <Alert tone={notice.startsWith("Couldn’t") ? "danger" : "success"}>{notice}</Alert>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <label htmlFor="payment-search" className="sr-only">
            Search payments
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="payment-search"
            type="search"
            className="ps-11"
            placeholder="Receipt, reference, invoice or student"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
        <div className={control}>
          <label htmlFor="payment-method" className={labelClass}>
            Method
          </label>
          <NativeSelect
            id="payment-method"
            className="w-auto min-w-40"
            value={get("method")}
            onChange={(event) => change({ method: event.target.value, page: "" })}
          >
            <option value="">All</option>
            {METHODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className={control}>
          <label htmlFor="payment-from" className={labelClass}>
            From
          </label>
          <Input
            id="payment-from"
            type="date"
            className="w-auto"
            value={get("from")}
            onChange={(event) => change({ from: event.target.value, page: "" })}
          />
        </div>
        <div className={control}>
          <label htmlFor="payment-to" className={labelClass}>
            To
          </label>
          <Input
            id="payment-to"
            type="date"
            className="w-auto"
            value={get("to")}
            onChange={(event) => change({ to: event.target.value, page: "" })}
          />
        </div>
        <div className={control}>
          <label htmlFor="payment-state" className={labelClass}>
            State
          </label>
          <NativeSelect
            id="payment-state"
            className="w-auto min-w-36"
            value={get("state")}
            onChange={(event) => change({ state: event.target.value, page: "" })}
          >
            <option value="">All</option>
            <option value="recorded">Recorded</option>
            <option value="reversed">Reversed</option>
          </NativeSelect>
        </div>
        {can("fees", "export") && (
          <Button
            variant="outline"
            className="ms-auto"
            loading={exporting}
            loadingText="Exporting…"
            onClick={() => void exportCsv()}
          >
            <Download aria-hidden="true" /> Export
          </Button>
        )}
      </div>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {list.isPending ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the payments">
          {list.error.message}
        </Alert>
      ) : list.data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">No payments match.</p>
      ) : (
        <>
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
              <caption className="sr-only">Payments</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  {[
                    "Receipt",
                    "Student",
                    "Invoice",
                    "Date",
                    "Method",
                    "Reference",
                    "Amount",
                    "Received by",
                  ].map((name) => (
                    <th
                      key={name}
                      scope="col"
                      className={name === "Amount" ? `${th} text-right` : th}
                    >
                      {name}
                    </th>
                  ))}
                  <th scope="col" className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.results.map((payment) => (
                  <tr key={payment.id} className="border-b border-line last:border-0">
                    <th scope="row" className={`${td} font-bold`}>
                      {payment.receipt_number}
                      {payment.state === "reversed" && (
                        <Badge tone="danger" className="ms-2">
                          Reversed
                        </Badge>
                      )}
                    </th>
                    <td className={td}>
                      {payment.student.full_name}
                      <span className="block text-caption text-muted">{payment.class_name}</span>
                    </td>
                    <td className={td}>
                      <Link
                        href={`/fees/invoices/${payment.invoice.id}`}
                        className="font-bold text-success underline-offset-2 hover:underline"
                      >
                        {payment.invoice.number}
                      </Link>
                    </td>
                    <td className={`${td} text-ink-soft`}>{dayMonth(payment.paid_on)}</td>
                    <td className={`${td} text-ink-soft`}>{methodLine(payment)}</td>
                    <td className={`${td} text-ink-soft`}>{payment.reference || "—"}</td>
                    <td
                      className={`${td} text-right font-bold tabular-nums ${payment.state === "reversed" ? "text-muted line-through" : ""}`}
                    >
                      {cedis(payment.amount)}
                    </td>
                    <td className={`${td} text-ink-soft`}>
                      {payment.online ? "Paid online" : payment.received_by || "—"}
                    </td>
                    <td className={`${td} text-right`}>
                      <PaymentActions payment={payment} onDone={setNotice} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="payments"
            onPageChange={(next) => change({ page: String(next) })}
          />
        </>
      )}
    </section>
  );
}

/** Payments: every receipt, with reversals (08/01). */
export function PaymentsPage() {
  const { can } = useSession();
  return (
    <FeesFrame
      tab="payments"
      description="Every payment recorded, with its receipt."
      actions={
        can("fees", "create") ? (
          <Button asChild>
            <Link href="/fees/payments/new">
              <Plus aria-hidden="true" /> Record payment
            </Link>
          </Button>
        ) : undefined
      }
    >
      <Payments />
    </FeesFrame>
  );
}
