"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { useMutation } from "@tanstack/react-query";
import { Download, Plus, Search, Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { planBadge } from "@/features/schools/statuses";
import { cedis, cedisCompact, count, dayMonth, parseDay } from "@/lib/format";
import { downloadFile } from "@/lib/download";

import { BillingShell } from "./billing-shell";
import { CreateInvoiceDialog, invoicePath } from "./create-invoice-dialog";
import {
  exportPath,
  invoiceQuery,
  PAGE_SIZE,
  useInvoices,
  useSendReminders,
  type BillingStats,
  type InvoiceRow,
} from "./api";
import { invoiceTone } from "./statuses";
import { useListFilters } from "./use-list-filters";

function Stats({ stats }: { stats: BillingStats }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Billed this term"
        value={cedisCompact(stats.billed.amount)}
        detail={`${count(stats.billed.invoices)} ${stats.billed.invoices === 1 ? "invoice" : "invoices"}`}
        bar="ink"
      />
      <StatCard
        label="Collected"
        value={cedisCompact(stats.collected.amount)}
        detail={`${stats.collected.percent}%`}
        bar="green"
      />
      <StatCard
        label="Outstanding"
        value={cedisCompact(stats.outstanding.amount)}
        detail={`${count(stats.outstanding.schools)} ${stats.outstanding.schools === 1 ? "school" : "schools"}`}
        bar="red"
      />
      <StatCard
        label="Yearly plan revenue"
        value={cedisCompact(stats.yearly_revenue.amount)}
        detail={`${count(stats.yearly_revenue.schools)} ${stats.yearly_revenue.schools === 1 ? "school" : "schools"}`}
        bar="gold"
      />
    </div>
  );
}

function InvoicesTable({ rows }: { rows: InvoiceRow[] }) {
  const th = "px-3 py-3 font-bold";
  const td = "px-3 py-4 align-middle text-body-sm text-ink";
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[60rem] border-collapse text-left font-sans">
        <caption className="sr-only">Platform invoices to schools</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              Invoice
            </th>
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Plan
            </th>
            <th scope="col" className={th}>
              Period
            </th>
            <th scope="col" className={`${th} text-right`}>
              Students
            </th>
            <th scope="col" className={`${th} text-right`}>
              Amount
            </th>
            <th scope="col" className={th}>
              Issued
            </th>
            <th scope="col" className={th}>
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((invoice) => {
            const plan = planBadge(invoice.plan?.label ?? null);
            return (
              <tr key={invoice.number} className="border-b border-line last:border-0">
                <td className={td}>
                  <Link
                    href={invoicePath(invoice.number)}
                    className="font-semibold text-success underline-offset-2 hover:underline"
                  >
                    {invoice.number}
                  </Link>
                </td>
                <td className={`${td} font-bold`}>
                  <Link
                    href={`/schools/${invoice.school.id}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {invoice.school.name}
                  </Link>
                </td>
                <td className={td}>{plan ? <Badge tone={plan.tone}>{plan.label}</Badge> : "—"}</td>
                <td className={`${td} text-muted`}>{invoice.period || "—"}</td>
                <td className={`${td} text-right tabular-nums`}>
                  {invoice.students === null ? "—" : count(invoice.students)}
                </td>
                <td className={`${td} text-right font-bold whitespace-nowrap tabular-nums`}>
                  {cedis(invoice.total)}
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  {dayMonth(parseDay(invoice.issued_on))}
                </td>
                <td className={td}>
                  <Badge tone={invoiceTone(invoice.status)}>{invoice.status_label}</Badge>
                  {invoice.status_detail && (
                    <span className="mt-0.5 block text-caption text-muted">
                      {invoice.status_detail}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RemindersDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const send = useSendReminders();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) send.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        size="sm"
        title="Send reminders?"
        description="Every school with an unpaid invoice gets an SMS and an email. Schools already reminded today are skipped."
      >
        <DialogBody>
          {send.isError && (
            <Alert tone="danger" role="alert">
              {send.error.message}
            </Alert>
          )}
          {send.isSuccess && (
            <Alert tone="success" role="status">
              {send.data.sent} {send.data.sent === 1 ? "reminder" : "reminders"} sent
              {send.data.already_reminded_today > 0
                ? `; ${send.data.already_reminded_today} already reminded today.`
                : "."}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{send.isSuccess ? "Close" : "Cancel"}</Button>
          </DialogClose>
          {!send.isSuccess && (
            <Button
              loading={send.isPending}
              loadingText="Sending…"
              onClick={() => send.mutate(undefined)}
            >
              <Send aria-hidden="true" /> Send reminders
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Invoices() {
  const { can } = useSession();
  const manage = can("billing.manage");
  const { filters, update, q, setQ } = useListFilters();
  const invoices = useInvoices(filters);
  const [dialog, setDialog] = useState<"create" | "remind" | null>(null);
  const download = useMutation({
    mutationFn: () => downloadFile(exportPath, invoiceQuery(filters), "invoices.csv"),
  });
  const schoolName = filters.school ? invoices.data?.results[0]?.school.name : undefined;

  return (
    <BillingShell
      actions={
        <>
          <Button
            variant="outline"
            loading={download.isPending}
            loadingText="Exporting…"
            onClick={() => download.mutate()}
          >
            <Download aria-hidden="true" /> Export
          </Button>
          {manage && (
            <Button onClick={() => setDialog("create")}>
              <Plus aria-hidden="true" /> Create invoice
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {download.isError && (
          <Alert tone="danger" role="alert" title="The export didn’t download">
            {download.error.message}
          </Alert>
        )}
        {invoices.data ? (
          <Stats stats={invoices.data.stats} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-36 rounded-2xl" />
            ))}
          </div>
        )}

        <Card className="flex flex-col gap-5" aria-label="Invoices">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-80">
              <label htmlFor="invoice-search" className="sr-only">
                Search invoice or school
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                id="invoice-search"
                type="search"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search invoice or school"
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="invoice-plan" className="font-sans text-label text-muted">
                Plan
              </label>
              <NativeSelect
                id="invoice-plan"
                value={filters.plan}
                onChange={(event) => update({ plan: event.target.value })}
                wrapperClassName="w-44"
              >
                <option value="">All</option>
                {invoices.data?.plans.map((plan) => (
                  <option key={plan.code} value={plan.code}>
                    {plan.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="invoice-status" className="font-sans text-label text-muted">
                Status
              </label>
              <NativeSelect
                id="invoice-status"
                value={filters.status}
                onChange={(event) => update({ status: event.target.value })}
                wrapperClassName="w-52"
              >
                <option value="">All</option>
                {invoices.data?.statuses.map((status) => (
                  <option key={status.code} value={status.code}>
                    {status.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {manage && (
              <Button variant="outline" className="ml-auto" onClick={() => setDialog("remind")}>
                <Send aria-hidden="true" /> Send reminders
              </Button>
            )}
          </div>

          {filters.school && (
            <p className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink">
              Showing one school’s invoices{schoolName ? `: ${schoolName}` : ""}.
              <Button
                variant="ghost"
                size="sm"
                className="text-success"
                onClick={() => update({ school: "" })}
              >
                <X aria-hidden="true" /> Show every school
              </Button>
            </p>
          )}

          {invoices.isPending && (
            <div role="status" aria-label="Loading invoices" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((key) => (
                <Skeleton key={key} className="h-14 rounded-lg" />
              ))}
            </div>
          )}
          {invoices.isError && (
            <div className="flex flex-col items-start gap-4">
              <Alert tone="danger" role="alert" title="We couldn’t load the invoices">
                {invoices.error.message}
              </Alert>
              <Button variant="outline" onClick={() => void invoices.refetch()}>
                Try again
              </Button>
            </div>
          )}
          {invoices.data &&
            (invoices.data.results.length > 0 ? (
              <div aria-busy={invoices.isPlaceholderData || undefined}>
                <InvoicesTable rows={invoices.data.results} />
              </div>
            ) : (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                No invoices match.
              </p>
            ))}
          {invoices.data && invoices.data.count > 0 && (
            <Pagination
              page={invoices.data.page}
              pageSize={invoices.data.page_size || PAGE_SIZE}
              count={invoices.data.count}
              totalPages={invoices.data.total_pages}
              noun={invoices.data.count === 1 ? "invoice" : "invoices"}
              onPageChange={(page) => update({ page })}
            />
          )}
        </Card>
      </div>

      <CreateInvoiceDialog
        open={dialog === "create"}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <RemindersDialog
        open={dialog === "remind"}
        onOpenChange={(open) => !open && setDialog(null)}
      />
    </BillingShell>
  );
}

/** Screen 02/08, Invoices tab. */
export function InvoicesPage() {
  return (
    <RequiresPermission permission="billing.view" title="Subscriptions & invoices">
      <Invoices />
    </RequiresPermission>
  );
}
