"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import Link from "next/link";
import { useState } from "react";

import { useAuditLog } from "@/features/settings/extras-api";
import { stamp } from "@/lib/format";

/** The staff profile's Activity tab: what this person did in the app, from the audit log
 * (people who can see the audit log only). */
export function StaffActivity({ accountId, name }: { accountId: string; name: string }) {
  const [page, setPage] = useState(1);
  const events = useAuditLog({ who: accountId, page: String(page) });
  const [now] = useState(() => new Date());
  return (
    <section aria-label="Activity" className="rounded-2xl border border-line bg-surface-raised p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">Activity</h2>
        <Link
          href={`/settings/audit-log?who=${accountId}`}
          className="font-sans text-body-sm font-bold text-ink underline-offset-2 hover:underline"
        >
          Open in the audit log
        </Link>
      </div>
      <div className="mt-4">
        {events.isPending ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : events.isError ? (
          <Alert tone="danger" role="alert">
            {events.error.message}
          </Alert>
        ) : events.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">{`Nothing recorded for ${name} yet.`}</p>
        ) : (
          <>
            <ol className="flex flex-col divide-y divide-line">
              {events.data.results.map((event) => (
                <li key={event.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-3">
                  <span className="w-36 shrink-0 font-sans text-body-sm text-muted tabular-nums">
                    {stamp(event.occurred_at, now)}
                  </span>
                  <span className="min-w-0 flex-1 font-sans text-body-sm text-ink">
                    <span className="font-bold">{event.action_label}</span>
                    {(event.summary || event.target_label) && (
                      <span className="block text-ink-soft">
                        {event.summary || event.target_label}
                      </span>
                    )}
                  </span>
                  {event.category && <Badge>{event.category}</Badge>}
                </li>
              ))}
            </ol>
            {events.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={events.data.page}
                pageSize={events.data.page_size}
                count={events.data.count}
                totalPages={events.data.total_pages}
                noun="events"
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
