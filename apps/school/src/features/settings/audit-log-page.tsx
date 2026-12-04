"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Download, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { stamp } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { AUDIT_EXPORT_PATH, useAuditLog, useAuditPeople, type AuditPerson } from "./extras-api";
import {
  actionTone,
  auditFiltersFrom,
  auditQuery,
  auditSearch,
  datesProblem,
  keptLine,
  type AuditFilters,
} from "./extras";
import { SettingsFrame, TabError } from "./settings-shell";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-top text-body-sm text-ink";
const select = "w-auto min-w-40";

function FilterBar({
  filters,
  people,
  categories,
  onChange,
}: {
  filters: AuditFilters;
  people: AuditPerson[];
  categories: { key: string; label: string }[];
  onChange: (next: Partial<AuditFilters>) => void;
}) {
  const apply = useCallback((q: string) => onChange({ q }), [onChange]);
  const [q, setQ] = useSearchBox(filters.q, apply);
  const problem = datesProblem(filters);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-60 flex-1">
          <label htmlFor="audit-search" className="sr-only">
            Search records and details
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="audit-search"
            type="search"
            className="ps-11"
            placeholder="Search records, details or names"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-who" className="font-sans text-label text-muted">
            User
          </label>
          <NativeSelect
            id="audit-who"
            className={select}
            value={filters.who}
            onChange={(event) => onChange({ who: event.target.value })}
          >
            <option value="">Everyone</option>
            <option value="system">System</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.role ? `${person.name} · ${person.role}` : person.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-category" className="font-sans text-label text-muted">
            Action
          </label>
          <NativeSelect
            id="audit-category"
            className={select}
            value={filters.category}
            onChange={(event) => onChange({ category: event.target.value })}
          >
            <option value="">All actions</option>
            {categories.map((category) => (
              <option key={category.key} value={category.key}>
                {category.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-since" className="font-sans text-label text-muted">
            From
          </label>
          <Input
            id="audit-since"
            type="date"
            className="w-auto"
            value={filters.since}
            max={filters.until || undefined}
            aria-invalid={problem ? true : undefined}
            onChange={(event) => onChange({ since: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-until" className="font-sans text-label text-muted">
            To
          </label>
          <Input
            id="audit-until"
            type="date"
            className="w-auto"
            value={filters.until}
            min={filters.since || undefined}
            aria-invalid={problem ? true : undefined}
            onChange={(event) => onChange({ until: event.target.value })}
          />
        </div>
      </div>
      {problem && (
        <p role="alert" className="font-sans text-caption text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

function Events() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = auditFiltersFrom(params);
  const datesWrong = datesProblem(filters) !== null;
  const log = useAuditLog(auditQuery(datesWrong ? { ...filters, since: "", until: "" } : filters));
  const people = useAuditPeople();
  const [now] = useState(() => new Date());
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Partial<AuditFilters>) => {
      const merged = { ...auditFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${auditSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );

  async function exportLog() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile(
        AUDIT_EXPORT_PATH,
        auditQuery(filters, { withPage: false }),
        "audit-log.csv",
      );
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setExporting(false);
    }
  }

  const rows = log.data?.results ?? [];
  const filtered = auditSearch({ ...filters, page: 1 }) !== "";

  return (
    <SettingsFrame
      tab="audit-log"
      actions={
        can("audit_log", "export") && (
          <Button
            variant="outline"
            loading={exporting}
            loadingText="Exporting…"
            disabled={datesWrong}
            onClick={() => void exportLog()}
          >
            <Download aria-hidden="true" /> Export log
          </Button>
        )
      }
    >
      <section
        aria-label="Audit log"
        className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <div>
          <h2 className="text-display-md text-ink">Audit log</h2>
          <p className="mt-1 font-sans text-body-sm text-muted">
            Who did what, and when. Nobody can change or delete these entries.
          </p>
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <FilterBar
          filters={filters}
          people={people.data ?? []}
          categories={log.data?.categories ?? []}
          onChange={change}
        />

        {log.isPending ? (
          <div role="status" aria-label="Loading the audit log" className="flex flex-col gap-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <Skeleton key={item} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : log.isError ? (
          <TabError message={message(log.error)} onRetry={() => void log.refetch()} />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center font-sans text-body-sm text-muted">
            {filtered ? "No events match these filters." : "Nothing has been recorded yet."}
          </p>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[60rem] border-collapse text-left font-sans">
              <caption className="sr-only">Audit events, newest first</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  <th scope="col" className={th}>
                    When
                  </th>
                  <th scope="col" className={th}>
                    User
                  </th>
                  <th scope="col" className={th}>
                    Action
                  </th>
                  <th scope="col" className={th}>
                    Record
                  </th>
                  <th scope="col" className={th}>
                    Details
                  </th>
                  <th scope="col" className={th}>
                    IP address
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((event) => (
                  <tr key={event.id} className="border-b border-line last:border-0">
                    <td className={`${td} whitespace-nowrap text-ink-soft tabular-nums`}>
                      <time dateTime={event.occurred_at}>{stamp(event.occurred_at, now)}</time>
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <Avatar name={event.who} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold">{event.who}</p>
                          {event.role && <p className="text-caption text-muted">{event.role}</p>}
                        </div>
                      </div>
                    </td>
                    <td className={td}>
                      <Badge tone={actionTone(event.action, event.category)}>
                        {event.action_label}
                      </Badge>
                    </td>
                    <td className={`${td} font-semibold`}>{event.target_label || "—"}</td>
                    <td className={`${td} max-w-80 text-ink-soft`}>{event.summary || "—"}</td>
                    <td className={`${td} whitespace-nowrap text-muted tabular-nums`}>
                      {event.ip || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {log.data && log.data.count > 0 && (
          <div className="flex flex-col gap-2">
            <Pagination
              page={log.data.page}
              pageSize={log.data.page_size}
              count={log.data.count}
              totalPages={log.data.total_pages}
              noun="events"
              onPageChange={(next) => change({ page: next })}
            />
            <p className="font-sans text-caption text-muted">
              {keptLine(log.data.kept_for_years)}. Addresses are partly hidden.
            </p>
          </div>
        )}
      </section>
    </SettingsFrame>
  );
}

/** Settings → Audit log (09/05): every change anyone made in the school's account. */
export function AuditLogPage() {
  const { can } = useSession();
  if (!can("audit_log")) {
    return (
      <SettingsFrame tab="audit-log">
        <span />
      </SettingsFrame>
    );
  }
  return <Events />;
}
