"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { useMutation } from "@tanstack/react-query";
import { Bell, Download, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { downloadFile } from "@/lib/download";
import { count } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";
import { useSearchBox } from "@/lib/use-search-box";

import {
  exportPath,
  filterQuery,
  markRequestsSeen,
  PAGE_SIZE,
  useRequests,
  useRequestSummary,
  type RequestFilters,
  type RequestSummary,
} from "./api";
import { daysText, filtersFrom, searchFor } from "./filters";
import { RequestsTable } from "./requests-table";
import { STAGE_FILTERS, STAGE_LABELS, type StageFilter } from "./stages";

function Stats({ summary }: { summary: RequestSummary }) {
  const days = summary.average_days_to_live;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="New"
        value={count(summary.counts.new ?? 0)}
        detail="Reply within 1 working day"
        bar="gold"
      />
      <StatCard
        label="In progress"
        value={count(summary.in_progress)}
        detail="Contacted or demo booked"
        bar="ink"
      />
      <StatCard
        label="Approved this month"
        value={count(summary.approved_this_month)}
        detail="Approved to become schools"
        bar="green"
      />
      <StatCard
        label="Average time to go live"
        value={days === null ? "—" : daysText(days)}
        detail={days === null ? "No schools created from requests yet" : "Request → school created"}
        bar="red"
      />
    </div>
  );
}

/** "N new requests since you last looked", kept for this visit even after it's reset. */
function useNewSinceLastLook(summary: RequestSummary | undefined): number | null {
  const [shown, setShown] = useState<number | null>(null);
  if (summary && shown === null) setShown(summary.new_since_last_seen);
  const loaded = shown !== null;
  useEffect(() => {
    if (loaded) void markRequestsSeen().catch(() => undefined);
  }, [loaded]);
  return shown;
}

function TableLoading() {
  return (
    <div role="status" aria-label="Loading requests" className="flex flex-col gap-3 py-2">
      {[0, 1, 2, 3, 4].map((key) => (
        <Skeleton key={key} className="h-14 rounded-lg" />
      ))}
    </div>
  );
}

function RequestsList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can, staff } = useSession();
  const filters = filtersFrom(new URLSearchParams(params.toString()));

  const summary = useRequestSummary();
  const requests = useRequests(filters);
  const newSince = useNewSinceLastLook(summary.data);
  const [now] = useState(() => new Date());

  const update = (change: Partial<RequestFilters>) => {
    const next = { ...filters, page: 1, ...change };
    router.replace(`${pathname}${searchFor(next)}`, { scroll: false });
  };
  const [q, setQ] = useSearchBox(filters.q, (value) => update({ q: value }));

  const download = useMutation({
    mutationFn: () => downloadFile(exportPath, filterQuery(filters), "join-requests.csv"),
  });

  const counts = summary.data?.counts;
  const chips = STAGE_FILTERS.map((stage: StageFilter) => ({
    value: stage,
    label: stage === "all" ? "All" : STAGE_LABELS[stage],
    count: counts ? (counts[stage] ?? 0) : undefined,
  }));
  const team = (summary.data?.team ?? []).filter(
    (person): person is { id: string; full_name: string } =>
      person.id !== null && person.id !== staff.id,
  );
  const filtered = filters.stage !== "all" || filters.owner !== "" || filters.q !== "";

  return (
    <>
      <PageHeader
        eyebrow="Onboarding / Requests"
        title="Onboarding requests"
        description="Schools that asked to join from the website"
        actions={
          can("onboarding.export") && (
            <Button
              variant="outline"
              loading={download.isPending}
              loadingText="Exporting…"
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
            {download.error.message || FALLBACK_ERROR}
          </Alert>
        )}

        {newSince !== null && newSince > 0 && (
          <p
            role="status"
            className="flex items-start gap-3 rounded-lg bg-accent-soft px-4 py-3.5 font-sans text-body-sm text-accent-ink"
          >
            <Bell aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span>
              <strong>
                {newSince} new {newSince === 1 ? "request" : "requests"}
              </strong>{" "}
              since you last looked. New requests notify the onboarding team in the console and by
              email.
            </span>
          </p>
        )}

        {summary.data ? (
          <Stats summary={summary.data} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-36 rounded-2xl" />
            ))}
          </div>
        )}

        <Card className="flex flex-col gap-5" aria-label="Requests">
          <div className="flex flex-wrap items-center gap-3">
            <FilterChips
              label="Stage"
              chips={chips}
              value={filters.stage}
              onChange={(stage) => update({ stage })}
            />
            <div className="relative w-full sm:w-72">
              <label htmlFor="request-search" className="sr-only">
                Search school or contact
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                id="request-search"
                type="search"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search school or contact"
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="request-owner" className="font-sans text-label text-muted">
              Assigned to
            </label>
            <NativeSelect
              id="request-owner"
              value={filters.owner}
              onChange={(event) => update({ owner: event.target.value })}
              wrapperClassName="w-56"
            >
              <option value="">Anyone</option>
              <option value="me">Me</option>
              <option value="none">Unassigned</option>
              {team.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name}
                </option>
              ))}
            </NativeSelect>
          </div>

          {requests.isPending && <TableLoading />}

          {requests.isError && (
            <div className="flex flex-col items-start gap-4">
              <Alert tone="danger" role="alert" title="We couldn’t load the requests">
                {requests.error.message}
              </Alert>
              <Button variant="outline" onClick={() => void requests.refetch()}>
                Try again
              </Button>
            </div>
          )}

          {requests.data &&
            (requests.data.results.length > 0 ? (
              <div aria-busy={requests.isPlaceholderData || undefined}>
                <RequestsTable rows={requests.data.results} now={now} />
              </div>
            ) : (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                {filtered
                  ? "No requests match these filters."
                  : "No schools have asked to join yet. Requests from the website’s form appear here."}
              </p>
            ))}

          {requests.data && requests.data.count > 0 && (
            <Pagination
              page={requests.data.page}
              pageSize={requests.data.page_size || PAGE_SIZE}
              count={requests.data.count}
              totalPages={requests.data.total_pages}
              noun={requests.data.count === 1 ? "request" : "requests"}
              onPageChange={(page) => update({ page })}
            />
          )}
        </Card>
      </div>
    </>
  );
}

/** Screen 02/11: join requests from the website. */
export function RequestsPage() {
  return (
    <RequiresPermission permission="onboarding.view" title="Onboarding requests">
      <RequestsList />
    </RequiresPermission>
  );
}
