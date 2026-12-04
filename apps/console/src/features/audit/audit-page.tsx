"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { useMutation } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { useTeam } from "@/features/team/api";
import { downloadFile } from "@/lib/download";
import { useSearchBox } from "@/lib/use-search-box";

import { exportPath, PAGE_SIZE, useAuditLog, type AuditEvent } from "./api";
import {
  actionTone,
  auditFiltersFrom,
  auditQuery,
  auditSearch,
  auditWhen,
  platformCategories,
  rangeProblem,
  targetText,
  type AuditFilters,
} from "./filters";

function useAuditFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = auditFiltersFrom(new URLSearchParams(params.toString()));
  const update = (change: Partial<AuditFilters>) => {
    const next = { ...filters, page: 1, ...change };
    router.replace(`${pathname}${auditSearch(next)}`, { scroll: false });
  };
  const [q, setQ] = useSearchBox(filters.q, (value) => update({ q: value }));
  return { filters, update, q, setQ };
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-top text-body-sm text-ink";

function EventsTable({ rows, now }: { rows: AuditEvent[]; now: Date }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[64rem] border-collapse text-left font-sans">
        <caption className="sr-only">Audit events, newest first</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              When
            </th>
            <th scope="col" className={th}>
              Who
            </th>
            <th scope="col" className={th}>
              Action
            </th>
            <th scope="col" className={th}>
              Target
            </th>
            <th scope="col" className={th}>
              Details
            </th>
            <th scope="col" className={th}>
              IP
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((event) => (
            <tr key={event.id} className="border-b border-line last:border-0">
              <td className={`${td} whitespace-nowrap text-ink-soft`}>
                <time dateTime={event.occurred_at}>{auditWhen(event.occurred_at, now)}</time>
              </td>
              <td className={`${td} font-semibold`}>{event.who}</td>
              <td className={td}>
                <Badge tone={actionTone(event)}>{event.action_label}</Badge>
              </td>
              <td className={`${td} max-w-64`}>{targetText(event)}</td>
              <td className={`${td} max-w-96 text-ink-soft`}>{event.summary || "—"}</td>
              <td className={`${td} whitespace-nowrap text-ink-soft tabular-nums`}>
                {event.ip || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AuditLog() {
  const { can } = useSession();
  const { filters, update, q, setQ } = useAuditFilters();
  const problem = rangeProblem(filters);
  const log = useAuditLog(filters);
  const team = useTeam();
  const [now] = useState(() => new Date());
  const download = useMutation({
    mutationFn: () => downloadFile(exportPath, auditQuery(filters), "audit-log.csv"),
  });
  const categories = platformCategories(log.data?.categories ?? []);

  return (
    <>
      <PageHeader
        eyebrow="Platform / Audit log"
        title="Platform audit log"
        description="Every action by platform staff and automated jobs. Events can’t be changed or deleted, and are kept for 7 years."
        actions={
          can("audit.export") && (
            <Button
              variant="outline"
              loading={download.isPending}
              loadingText="Exporting…"
              disabled={problem !== null}
              onClick={() => download.mutate()}
            >
              <Download aria-hidden="true" /> Export
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-6">
        {download.isError && (
          <Alert tone="danger" role="alert" title="The export didn’t download">
            {download.error.message}
          </Alert>
        )}

        <Card className="flex flex-col gap-5" aria-label="Audit events">
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative w-full sm:w-80">
              <label htmlFor="audit-search" className="sr-only">
                Search school, invoice or person
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                id="audit-search"
                type="search"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search school, invoice or person"
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="audit-who" className="font-sans text-label text-muted">
                Who
              </label>
              <NativeSelect
                id="audit-who"
                value={filters.who}
                onChange={(event) => update({ who: event.target.value })}
                wrapperClassName="w-52"
              >
                <option value="">Anyone</option>
                <option value="system">System (automated jobs)</option>
                {/* The API only filters by active members; search finds the others by name. */}
                {team.data?.members
                  .filter((member) => member.is_active)
                  .map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.full_name}
                    </option>
                  ))}
              </NativeSelect>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="audit-category" className="font-sans text-label text-muted">
                Action
              </label>
              <NativeSelect
                id="audit-category"
                value={filters.category}
                onChange={(event) => update({ category: event.target.value })}
                wrapperClassName="w-48"
              >
                <option value="">All</option>
                {categories.map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.label}
                  </option>
                ))}
                {filters.category &&
                  !categories.some((option) => option.key === filters.category) && (
                    <option value={filters.category}>{filters.category}</option>
                  )}
              </NativeSelect>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="audit-since" className="font-sans text-label text-muted">
                From
              </label>
              <Input
                id="audit-since"
                type="date"
                value={filters.since}
                max={filters.until || undefined}
                onChange={(event) => update({ since: event.target.value })}
                className="w-44"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="audit-until" className="font-sans text-label text-muted">
                To
              </label>
              <Input
                id="audit-until"
                type="date"
                value={filters.until}
                min={filters.since || undefined}
                onChange={(event) => update({ until: event.target.value })}
                className="w-44"
              />
            </div>
          </div>

          {problem && (
            <Alert tone="warning" role="alert">
              {problem}
            </Alert>
          )}
          {log.isPending && (
            <div role="status" aria-label="Loading audit events" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((key) => (
                <Skeleton key={key} className="h-14 rounded-lg" />
              ))}
            </div>
          )}
          {log.isError && (
            <Alert tone="danger" role="alert" title="We couldn’t load the audit log">
              {log.error.message}
            </Alert>
          )}
          {log.data &&
            (log.data.results.length > 0 ? (
              <div aria-busy={log.isPlaceholderData || undefined}>
                <EventsTable rows={log.data.results} now={now} />
              </div>
            ) : (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                No events match these filters.
              </p>
            ))}
          {log.data && log.data.count > 0 && (
            <Pagination
              page={log.data.page}
              pageSize={log.data.page_size || PAGE_SIZE}
              count={log.data.count}
              totalPages={log.data.total_pages}
              noun={log.data.count === 1 ? "event" : "events"}
              onPageChange={(page) => update({ page })}
            />
          )}
        </Card>
      </div>
    </>
  );
}

/** Screen 02/17. Only the Super Admin sees full IP addresses; others see 41.66.x.x. */
export function AuditPage() {
  return (
    <RequiresPermission permission="audit.view" title="Platform audit log">
      <AuditLog />
    </RequiresPermission>
  );
}
