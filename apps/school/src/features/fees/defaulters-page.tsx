"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { CalendarClock, Download, Printer, Search, Send } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { useClasses } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { cedis, count, dayMonth, toAmount } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useDefaulters, useRemindInvoices } from "./api";
import { FeesFrame } from "./fees-frame";
import { PlanDialog } from "./plan-dialog";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";
const control = "flex flex-col gap-1";
const labelClass = "font-sans text-label text-muted";
const box = "size-5 cursor-pointer accent-success";
const number = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 2 });
const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const OWED = [
  { value: "", label: "Any amount" },
  { value: "100", label: "GH₵ 100" },
  { value: "500", label: "GH₵ 500" },
  { value: "1000", label: "GH₵ 1,000" },
];
const LATE = [
  { value: "", label: "Any" },
  { value: "7", label: "7+ days" },
  { value: "14", label: "14+ days" },
  { value: "30", label: "30+ days" },
];

function Defaulters() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const get = (key: string) => params.get(key) ?? "";
  const query = {
    term: get("term") || undefined,
    class: get("class") || undefined,
    min_owed: get("min_owed") || undefined,
    days_late: get("days_late") || undefined,
    promised: get("promised") || undefined,
    q: get("q") || undefined,
  };
  const list = useDefaulters({ ...query, page: get("page") || undefined });
  const classes = useClasses({});
  const remind = useRemindInvoices();
  const [chosen, setChosen] = useState<string[]>([]);
  const [planFor, setPlanFor] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const change = useCallback(
    (next: Record<string, string>) => {
      const search = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      setChosen([]);
      const text = search.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router, setChosen],
  );
  const applySearch = useCallback(
    (value: string) => change({ q: value.trim(), page: "" }),
    [change],
  );
  const [typed, setTyped] = useSearchBox(get("q"), applySearch);

  const rows = list.data?.results ?? [];
  const onPage = rows.map((row) => row.id);
  const picked = chosen.filter((id) => onPage.includes(id));
  const all = onPage.length > 0 && picked.length === onPage.length;
  const summary = list.data?.summary;
  const classNames = [...new Set((classes.data?.results ?? []).map((item) => item.name))];
  const canRemind = can("fees", "edit");

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/fees/defaulters/export/", query, "defaulters.csv");
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setExporting(false);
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
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        {can("fees", "export") && (
          <Button
            variant="outline"
            loading={exporting}
            loadingText="Exporting…"
            onClick={() => void exportCsv()}
          >
            <Download aria-hidden="true" /> Export
          </Button>
        )}
        <Button variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden="true" /> Print list
        </Button>
      </div>
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Students owing"
            value={count(summary.students)}
            detail="past the due date"
            bar="red"
          />
          <StatCard label="Total owing" value={cedis(summary.owed)} bar="gold" />
          <StatCard label="Over 30 days late" value={count(summary.over_30_days)} bar="ink" />
          <StatCard
            label="Promised to pay"
            value={count(summary.promised)}
            detail="Payment plans"
            bar="green"
          />
        </div>
      )}
      <section
        aria-label="Defaulters"
        className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end gap-3 print:hidden">
          <div className="relative min-w-48 flex-1 sm:max-w-xs">
            <label htmlFor="defaulter-search" className="sr-only">
              Search students or invoices
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id="defaulter-search"
              type="search"
              className="ps-11"
              placeholder="Student or invoice"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
          {classNames.length > 0 && (
            <div className={control}>
              <label htmlFor="defaulter-class" className={labelClass}>
                Class
              </label>
              <NativeSelect
                id="defaulter-class"
                className="w-auto min-w-32"
                value={get("class")}
                onChange={(event) => change({ class: event.target.value, page: "" })}
              >
                <option value="">All</option>
                {classNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          <div className={control}>
            <label htmlFor="defaulter-owed" className={labelClass}>
              Owing at least
            </label>
            <NativeSelect
              id="defaulter-owed"
              className="w-auto min-w-36"
              value={get("min_owed")}
              onChange={(event) => change({ min_owed: event.target.value, page: "" })}
            >
              {OWED.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className={control}>
            <label htmlFor="defaulter-late" className={labelClass}>
              Days late
            </label>
            <NativeSelect
              id="defaulter-late"
              className="w-auto min-w-32"
              value={get("days_late")}
              onChange={(event) => change({ days_late: event.target.value, page: "" })}
            >
              {LATE.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Checkbox
            checked={get("promised") === "1"}
            onChange={(event) => change({ promised: event.target.checked ? "1" : "", page: "" })}
            label="Promised to pay only"
          />
        </div>
        {canRemind && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-sunken px-4 py-3 print:hidden">
            <p className="me-auto font-sans text-body-sm text-ink-soft">
              {picked.length > 0
                ? `${picked.length} selected`
                : "Tick students to remind them, or to set up a payment plan for one."}
            </p>
            <Button
              size="sm"
              disabled={picked.length === 0}
              loading={remind.isPending}
              loadingText="Sending…"
              onClick={() =>
                remind.mutate(picked, {
                  onSuccess: (result) => {
                    setChosen([]);
                    setNotice(
                      `${result.sent} ${result.sent === 1 ? "reminder" : "reminders"} sent.` +
                        (result.skipped > 0
                          ? ` ${result.skipped} skipped (reminded today already, or no SMS).`
                          : ""),
                    );
                  },
                })
              }
            >
              <Send aria-hidden="true" /> Send reminder SMS
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={picked.length !== 1}
              onClick={() => setPlanFor(picked[0] ?? null)}
            >
              <CalendarClock aria-hidden="true" /> Set up payment plan
            </Button>
          </div>
        )}
        {list.isPending ? (
          <Skeleton className="h-64 rounded-xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the defaulters">
            {list.error.message}
          </Alert>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            Nobody owes past the due date with these filters.
          </p>
        ) : (
          <>
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
                <caption className="sr-only">Students owing past the due date</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {canRemind && (
                      <th scope="col" className={`${th} w-12 print:hidden`}>
                        <input
                          type="checkbox"
                          className={box}
                          aria-label="Select everyone on this page"
                          checked={all}
                          onChange={(event) => setChosen(event.target.checked ? onPage : [])}
                        />
                      </th>
                    )}
                    <th scope="col" className={th}>
                      Student
                    </th>
                    <th scope="col" className={th}>
                      Invoice
                    </th>
                    <th scope="col" className={`${th} text-right`}>
                      Billed
                    </th>
                    <th scope="col" className={`${th} text-right`}>
                      Paid
                    </th>
                    <th scope="col" className={`${th} text-right`}>
                      Owing
                    </th>
                    <th scope="col" className={th}>
                      Days late
                    </th>
                    <th scope="col" className={th}>
                      Last reminder
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-line last:border-0">
                      {canRemind && (
                        <td className={`${td} print:hidden`}>
                          <input
                            type="checkbox"
                            className={box}
                            aria-label={`Select ${row.student.full_name}`}
                            checked={picked.includes(row.id)}
                            onChange={(event) =>
                              setChosen((current) =>
                                event.target.checked
                                  ? [...current, row.id]
                                  : current.filter((id) => id !== row.id),
                              )
                            }
                          />
                        </td>
                      )}
                      <th scope="row" className={`${td} font-normal`}>
                        <span className="flex items-center gap-3">
                          <Avatar name={row.student.full_name} size="sm" />
                          <span className="flex flex-col">
                            <span className="font-bold">{row.student.full_name}</span>
                            <span className="text-caption text-muted">{row.class_name}</span>
                          </span>
                          {row.promised && <Badge tone="success">Plan</Badge>}
                        </span>
                      </th>
                      <td className={td}>
                        <Link
                          href={`/fees/invoices/${row.id}`}
                          className="font-bold text-success underline-offset-2 hover:underline"
                        >
                          {row.number}
                        </Link>
                      </td>
                      <td className={`${td} text-right tabular-nums`}>
                        {number.format(toAmount(row.total))}
                      </td>
                      <td className={`${td} text-right tabular-nums`}>
                        {number.format(toAmount(row.paid))}
                      </td>
                      <td className={`${td} text-right font-bold tabular-nums`}>
                        {number.format(toAmount(row.balance))}
                      </td>
                      <td className={td}>
                        <Badge tone={row.over_30_days ? "danger" : "warning"}>
                          {row.days_late}
                        </Badge>
                      </td>
                      <td className={`${td} text-ink-soft`}>
                        {row.last_reminder
                          ? `${dayMonth(row.last_reminder.slice(0, 10))} · SMS`
                          : "—"}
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
              noun="students"
              onPageChange={(next) => change({ page: String(next) })}
            />
          </>
        )}
      </section>
      <PlanDialog
        invoiceId={planFor}
        onOpenChange={(open) => {
          if (!open) setPlanFor(null);
        }}
        onDone={(text) => {
          setChosen([]);
          setNotice(text);
        }}
      />
    </div>
  );
}

/** Fee defaulters (08/14): balances past the due date, every term unless one is chosen. */
export function DefaultersPage() {
  return (
    <FeesFrame tab="defaulters" title="Fee defaulters" description="Balances past the due date.">
      <Defaulters />
    </FeesFrame>
  );
}
