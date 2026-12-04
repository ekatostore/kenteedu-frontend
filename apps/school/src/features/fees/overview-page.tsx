"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Pencil, Plus, Send } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, cedisCompact, count, toAmount } from "@/lib/format";

import { useFeeTerms, useFeesOverview, useInvoices, useRemindOverdue } from "./api";
import { FamilyFees } from "./family-fees";
import { FeesFrame } from "./fees-frame";
import { InvoiceTable } from "./invoice-table";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const number = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 2 });

function RemindDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const remind = useRemindOverdue();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) remind.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Send fee reminders?"
        description="Each overdue invoice’s primary guardian gets an SMS with the balance. An invoice is reminded at most once a day."
      >
        <DialogBody>
          {remind.isError && (
            <Alert tone="danger" role="alert">
              {remind.error instanceof ApiError ? remind.error.message : FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={remind.isPending}
            loadingText="Sending…"
            onClick={() =>
              remind.mutate(undefined, {
                onSuccess: (result) => {
                  onDone(
                    `${result.sent} ${result.sent === 1 ? "reminder" : "reminders"} sent.` +
                      (result.skipped > 0
                        ? ` ${result.skipped} skipped (reminded today already, or no phone).`
                        : ""),
                  );
                  onOpenChange(false);
                },
              })
            }
          >
            <Send aria-hidden="true" /> Send reminders
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TermPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (term: string) => void;
}) {
  const terms = useFeeTerms();
  const list = terms.data?.results ?? [];
  if (list.length < 2) return null;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-sans text-label text-muted">
        Term
      </label>
      <NativeSelect
        id={id}
        className="w-auto min-w-48"
        value={value || terms.data?.current || ""}
        onChange={(event) => onChange(event.target.value)}
      >
        {list.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

function Overview() {
  const { account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const whole = account.role.data_scope === "all";
  const overview = useFeesOverview(term, whole);
  const invoices = useInvoices({ term: term || undefined, status: "owing" }, whole);
  const data = overview.data;

  if (overview.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (overview.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the fees overview">
        {overview.error.message}
      </Alert>
    );
  }
  const grid = data?.fee_grid;
  return (
    <div className="flex flex-col gap-6">
      <TermPicker
        id="fees-term"
        value={term}
        onChange={(next) => router.replace(`${pathname}?term=${next}`, { scroll: false })}
      />
      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Expected this term"
              value={cedisCompact(data.expected)}
              detail={cedis(data.expected)}
              bar="ink"
            />
            <StatCard
              label="Collected"
              value={cedisCompact(data.collected)}
              detail={data.collected_rate === null ? "—" : `${data.collected_rate}%`}
              bar="green"
            />
            <StatCard
              label="Outstanding"
              value={cedisCompact(data.outstanding)}
              detail={`${count(data.owing_students)} ${data.owing_students === 1 ? "student" : "students"} · ${count(data.overdue_students)} overdue`}
              bar="red"
            />
            <StatCard
              label="Today"
              value={cedis(data.today.amount)}
              detail={`${data.today.count} ${data.today.count === 1 ? "payment" : "payments"} · ${data.today.momo} MoMo`}
              bar="gold"
            />
          </div>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
            <section aria-labelledby="grid-heading" className={card}>
              <h2 id="grid-heading" className="font-display text-title text-ink">
                {`Fee structure · ${data.term.name}`}
              </h2>
              {!grid || grid.structures.length === 0 ? (
                <p className="mt-4 font-sans text-body-sm text-muted">
                  No active fee structure for this term yet.
                </p>
              ) : (
                <div className="relative -mx-3 mt-4 overflow-x-auto">
                  <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
                    <caption className="sr-only">Fee items by structure</caption>
                    <thead>
                      <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                        <th scope="col" className="px-3 py-3 font-bold">
                          Fee item
                        </th>
                        {grid.structures.map((structure) => (
                          <th
                            key={structure.id}
                            scope="col"
                            className="px-3 py-3 text-right font-bold"
                            title={structure.levels.join(", ")}
                          >
                            {structure.name}
                          </th>
                        ))}
                        <th scope="col" className="px-3 py-3 font-bold">
                          Frequency
                        </th>
                        <th scope="col" className="px-3 py-3 font-bold">
                          Required
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {grid.items.map((item) => (
                        <tr key={item.name} className="border-b border-line last:border-0">
                          <th scope="row" className="px-3 py-3 text-body-sm font-bold text-ink">
                            {item.name}
                          </th>
                          {grid.structures.map((structure) => {
                            const value = item.amounts[structure.id];
                            return (
                              <td
                                key={structure.id}
                                className="px-3 py-3 text-right text-body-sm text-ink tabular-nums"
                              >
                                {value === undefined ? "—" : number.format(toAmount(value))}
                              </td>
                            );
                          })}
                          <td className="px-3 py-3 text-body-sm text-ink-soft">
                            {item.frequency || "Per term"}
                          </td>
                          <td className="px-3 py-3">
                            <Badge tone={item.required ? "success" : "neutral"}>
                              {item.required ? "Yes" : "Optional"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Button asChild variant="outline" className="mt-4">
                <Link href={`/fees/structures${term ? `?term=${term}` : ""}`}>
                  <Pencil aria-hidden="true" /> Edit fee structure
                </Link>
              </Button>
            </section>
            <section aria-labelledby="levels-heading" className={card}>
              <h2 id="levels-heading" className="font-display text-title text-ink">
                Collection by fee structure
              </h2>
              {data.by_stage.length === 0 ? (
                <p className="mt-4 font-sans text-body-sm text-muted">No invoices this term yet.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-4">
                  {data.by_stage.map((row) => {
                    const rate = row.rate ?? 0;
                    return (
                      <li
                        key={row.name}
                        className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3rem] items-center gap-3 font-sans"
                      >
                        <span className="truncate text-body-sm font-bold text-ink">{row.name}</span>
                        <span
                          className="h-2.5 overflow-hidden rounded-full bg-surface-sunken"
                          aria-hidden="true"
                        >
                          <span
                            className={`block h-full ${rate >= 80 ? "bg-success" : "bg-accent"}`}
                            style={{ width: `${Math.min(100, rate)}%` }}
                          />
                        </span>
                        <span className="text-right text-body-sm font-bold text-ink">
                          {row.rate === null ? "—" : `${Math.round(rate)}%`}
                        </span>
                        <span className="sr-only">{`${cedis(row.collected)} of ${cedis(row.expected)} collected`}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
      <section aria-labelledby="owing-heading" className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="owing-heading" className="me-auto font-display text-title text-ink">
            Invoices still owing
          </h2>
          <Button asChild variant="outline">
            <Link href={`/fees/invoices${term ? `?term=${term}` : ""}`}>All invoices</Link>
          </Button>
        </div>
        {invoices.isPending ? (
          <Skeleton className="mt-4 h-48 rounded-xl" />
        ) : invoices.isError ? (
          <Alert tone="danger" role="alert" className="mt-4">
            {invoices.error.message}
          </Alert>
        ) : invoices.data.results.length === 0 ? (
          <p className="mt-4 font-sans text-body-sm text-muted">Nothing owing this term.</p>
        ) : (
          <div className="mt-4">
            <InvoiceTable
              rows={invoices.data.results.slice(0, 10)}
              caption="Invoices still owing"
            />
          </div>
        )}
      </section>
    </div>
  );
}

/** Fees overview (08/01). */
export function FeesOverviewPage() {
  const { account, can } = useSession();
  const [reminding, setReminding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  if (account.role.kind !== "staff") {
    return <FamilyFees />;
  }
  return (
    <FeesFrame
      tab="overview"
      description="Amounts in GH₵."
      actions={
        <div className="flex flex-wrap gap-2">
          {can("fees", "edit") && (
            <Button variant="outline" onClick={() => setReminding(true)}>
              <Send aria-hidden="true" /> Send reminders
            </Button>
          )}
          {can("fees", "create") && (
            <Button asChild>
              <Link href="/fees/payments/new">
                <Plus aria-hidden="true" /> Record payment
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div role="status" className={notice ? "mb-4" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <Overview />
      <RemindDialog open={reminding} onOpenChange={setReminding} onDone={setNotice} />
    </FeesFrame>
  );
}
