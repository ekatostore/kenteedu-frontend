"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { BellRing, Check, Search, Undo2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { useSearchBox } from "@/lib/use-search-box";

import { useApproval, useApprove, useExamOptions, useRemind, type ApprovalRow } from "./api";
import { APPROVAL_TABS, sheetStatus, type ApprovalTab } from "./exams";
import { ExamsFrame } from "./exams-frame";
import { SendBackDialog } from "./send-back-dialog";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;
const isTab = (value: string | null): value is ApprovalTab =>
  APPROVAL_TABS.some((tab) => tab.value === value);
const rowTitle = (row: ApprovalRow) => `${row.school_class.name} · ${row.subject.name}`;

function Approval() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const whole = account.role.data_scope === "all";
  const raw = params.get("tab");
  const tab: ApprovalTab = isTab(raw) ? raw : "waiting";
  const term = params.get("term") ?? "";
  const q = params.get("q") ?? "";
  const options = useExamOptions(term);
  const approval = useApproval({ tab, term: term || undefined, q: q || undefined }, whole);
  const approve = useApprove();
  const remind = useRemind();
  const [selected, setSelected] = useState<string[]>([]);
  const [sendingBack, setSendingBack] = useState<ApprovalRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
        else query.delete(key);
      }
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((value: string) => change({ q: value.trim() }), [change]);
  const [search, setSearch] = useSearchBox(q, applySearch);

  const data = approval.data;
  const rows = data?.results ?? [];
  const waitingIds = rows.flatMap((row) =>
    row.sheet.id && row.sheet.status === "submitted" ? [row.sheet.id] : [],
  );
  const chosen = selected.filter((id) => waitingIds.includes(id));
  const editor = can("exams", "edit");
  const allChosen = waitingIds.length > 0 && chosen.length === waitingIds.length;

  function pickTab(next: ApprovalTab) {
    setSelected([]);
    setProblem(null);
    change({ tab: next === "waiting" ? "" : next });
  }

  function approveSheets(ids: string[]) {
    setProblem(null);
    setNotice(null);
    approve.mutate(ids, {
      onSuccess: (result) => {
        setSelected([]);
        setNotice(
          `${result.approved} ${result.approved === 1 ? "gradebook" : "gradebooks"} approved.`,
        );
      },
      onError: (failure) => setProblem(message(failure)),
    });
  }

  function sendReminders() {
    setProblem(null);
    setNotice(null);
    remind.mutate(term, {
      onSuccess: (result) =>
        setNotice(
          result.teachers === 0
            ? "No reminders were sent. A teacher is reminded at most once a day, and only if they have an email address."
            : `Reminded ${result.teachers} ${result.teachers === 1 ? "teacher" : "teachers"} about ${result.sheets} ${result.sheets === 1 ? "gradebook" : "gradebooks"}.`,
        ),
      onError: (failure) => setProblem(message(failure)),
    });
  }

  const counts = data?.counts;
  const chips = APPROVAL_TABS.map((item) => ({
    value: item.value,
    label: item.label,
    count: counts?.[item.value],
  }));

  return (
    <ExamsFrame
      tab="approval"
      eyebrow="Academics / Exams & results"
      title="Results approval"
      description={
        data
          ? `${data.term.name} · Check each class–subject’s scores before report cards are made.`
          : undefined
      }
    >
      {!whole ? (
        <Alert tone="info" title="Only whole-school staff approve results">
          Results approval is for the head teacher and administrators. Your own gradebooks are under{" "}
          <Link href="/exams/gradebook" className="font-bold underline">
            Gradebook
          </Link>
          .
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          <div role="status" className={notice ? "" : "sr-only"}>
            {notice && <Alert tone="success">{notice}</Alert>}
          </div>
          {problem && (
            <Alert tone="danger" role="alert">
              {problem}
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Waiting for approval"
              value={counts ? String(counts.waiting) : "—"}
              bar="gold"
            />
            <StatCard label="Approved" value={counts ? String(counts.approved) : "—"} bar="green" />
            <StatCard label="Sent back" value={counts ? String(counts.returned) : "—"} bar="red" />
            <StatCard
              label="Not submitted"
              value={counts ? String(counts.not_submitted) : "—"}
              detail={counts ? `of ${counts.total} class–subjects` : undefined}
              bar="ink"
            />
          </div>

          <section
            aria-label="Gradebooks"
            className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-end gap-3">
              <FilterChips
                label="Show"
                chips={chips}
                value={tab}
                onChange={pickTab}
                className="me-auto"
              />
              <div className="relative min-w-56 flex-1 sm:max-w-xs">
                <label htmlFor="approval-search" className="sr-only">
                  Search class, subject or teacher
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
                />
                <Input
                  id="approval-search"
                  type="search"
                  className="ps-11"
                  placeholder="Search class, subject or teacher"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              {options.data && options.data.terms.length > 1 && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="approval-term" className="font-sans text-label text-muted">
                    Term
                  </label>
                  <NativeSelect
                    id="approval-term"
                    className="w-auto min-w-40"
                    value={term || options.data.term.id}
                    onChange={(event) => {
                      setSelected([]);
                      change({ term: event.target.value });
                    }}
                  >
                    {options.data.terms.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
            </div>

            {editor && tab === "waiting" && waitingIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-sunken px-4 py-3">
                <p className="me-auto font-sans text-body-sm text-ink-soft">
                  {chosen.length > 0
                    ? `${chosen.length} selected`
                    : "Select the gradebooks you’ve checked, then approve them together."}
                </p>
                <Button
                  variant="brand"
                  size="sm"
                  disabled={chosen.length === 0}
                  loading={approve.isPending}
                  loadingText="Approving…"
                  onClick={() => approveSheets(chosen)}
                >
                  <Check aria-hidden="true" /> Approve selected
                </Button>
              </div>
            )}
            {editor && tab === "not_submitted" && rows.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-sunken px-4 py-3">
                <p className="me-auto font-sans text-body-sm text-ink-soft">
                  Email each teacher a list of the gradebooks they still need to submit.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  loading={remind.isPending}
                  loadingText="Sending…"
                  onClick={sendReminders}
                >
                  <BellRing aria-hidden="true" /> Remind teachers
                </Button>
              </div>
            )}

            {approval.isPending ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : approval.isError ? (
              <Alert tone="danger" role="alert" title="We couldn’t load results approval">
                {approval.error.message}
              </Alert>
            ) : rows.length === 0 ? (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                {q
                  ? "Nothing matches your search."
                  : tab === "waiting"
                    ? "Nothing is waiting for approval."
                    : tab === "approved"
                      ? "No gradebook is approved yet."
                      : tab === "returned"
                        ? "No gradebook is sent back."
                        : "Every gradebook is submitted."}
              </p>
            ) : (
              <div className="relative -mx-3 overflow-x-auto">
                <table className="w-full min-w-[48rem] border-collapse text-left font-sans">
                  <caption className="sr-only">{`Gradebooks: ${APPROVAL_TABS.find((item) => item.value === tab)?.label}`}</caption>
                  <thead>
                    <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                      {editor && tab === "waiting" && (
                        <th scope="col" className={`${th} w-12`}>
                          <input
                            type="checkbox"
                            aria-label="Select all"
                            className="size-5 cursor-pointer accent-success"
                            checked={allChosen}
                            onChange={(event) =>
                              setSelected(event.target.checked ? waitingIds : [])
                            }
                          />
                        </th>
                      )}
                      {["Class · subject", "Teacher", "Average", "Checks", "Status"].map((name) => (
                        <th key={name} scope="col" className={th}>
                          {name}
                        </th>
                      ))}
                      <th scope="col" className={th}>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const id = row.sheet.id;
                      const status = sheetStatus(row.sheet.status);
                      const href = `/exams/gradebook?${new URLSearchParams({
                        class: row.school_class.id,
                        subject: row.subject.id,
                        ...(term ? { term } : {}),
                      }).toString()}`;
                      const canReturn =
                        editor &&
                        id &&
                        (row.sheet.status === "submitted" || row.sheet.status === "approved");
                      return (
                        <tr
                          key={`${row.school_class.id}:${row.subject.id}`}
                          className="border-b border-line last:border-0"
                        >
                          {editor && tab === "waiting" && (
                            <td className={td}>
                              {id && row.sheet.status === "submitted" && (
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${rowTitle(row)}`}
                                  className="size-5 cursor-pointer accent-success"
                                  checked={chosen.includes(id)}
                                  onChange={(event) =>
                                    setSelected((current) =>
                                      event.target.checked
                                        ? [...current, id]
                                        : current.filter((item) => item !== id),
                                    )
                                  }
                                />
                              )}
                            </td>
                          )}
                          <th scope="row" className={`${td} font-bold`}>
                            {rowTitle(row)}
                          </th>
                          <td className={`${td} text-ink-soft`}>{row.teacher ?? "No teacher"}</td>
                          <td className={`${td} tabular-nums`}>{row.average ?? "—"}</td>
                          <td className={td}>
                            {row.flags.length === 0 ? (
                              <span className="text-muted">—</span>
                            ) : (
                              <span className="flex flex-wrap gap-1">
                                {row.flags.map((flag) => (
                                  <Badge
                                    key={flag.kind}
                                    tone={flag.kind === "over_max" ? "danger" : "warning"}
                                  >
                                    {flag.label}
                                  </Badge>
                                ))}
                              </span>
                            )}
                          </td>
                          <td className={td}>
                            <Badge tone={status.tone}>
                              {row.sheet.status_label || status.label}
                            </Badge>
                          </td>
                          <td className={`${td} text-right whitespace-nowrap`}>
                            <span className="inline-flex items-center gap-1">
                              <Link
                                href={href}
                                className="hover-tint inline-flex min-h-11 items-center rounded-lg px-3 font-bold text-success underline-offset-2 hover:underline"
                              >
                                {row.sheet.status === "submitted" ? "Review" : "Open"}
                                <span className="sr-only">{` ${rowTitle(row)}`}</span>
                              </Link>
                              {canReturn && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSendingBack(row)}
                                >
                                  <Undo2 aria-hidden="true" /> Send back
                                  <span className="sr-only">{` ${rowTitle(row)}`}</span>
                                </Button>
                              )}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
      <SendBackDialog
        sheet={sendingBack?.sheet.id ?? null}
        title={sendingBack ? rowTitle(sendingBack) : ""}
        onOpenChange={(open) => {
          if (!open) setSendingBack(null);
        }}
        onDone={(text) => {
          setProblem(null);
          setNotice(text);
        }}
      />
    </ExamsFrame>
  );
}

/** Results approval (06/16). */
export function ApprovalPage() {
  return <Approval />;
}
