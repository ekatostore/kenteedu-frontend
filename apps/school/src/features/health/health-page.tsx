"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { useClasses } from "@/features/classes/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { stamp } from "@/lib/format";

import { useHealthAlerts, useVisits, type VisitQuery } from "./api";
import { OUTCOMES, outcomeTone } from "./health";

const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";

function useQueryState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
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
  return { params, change };
}

/** A student's visits, for their profile. */
export function StudentVisits({ studentId, name }: { studentId: string; name: string }) {
  const visits = useVisits({ student: studentId });
  return (
    <section
      aria-label="Sick-bay visits"
      className="rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">Sick-bay visits</h2>
        {visits.data?.can_record && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/health/visits/new?student=${studentId}&name=${encodeURIComponent(name)}`}>
              <Plus aria-hidden="true" /> Record visit
            </Link>
          </Button>
        )}
      </div>
      <div className="mt-4">
        {visits.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : visits.isError ? (
          <Alert tone="danger" role="alert">
            {visits.error.message}
          </Alert>
        ) : visits.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">No visits.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {visits.data.results.map((visit) => (
              <li key={visit.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col font-sans">
                  <Link
                    href={`/health/visits/${visit.id}`}
                    className="text-body font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {visit.complaint}
                  </Link>
                  <span className="text-body-sm text-ink-soft">{stamp(visit.visited_at)}</span>
                </span>
                <Badge tone={outcomeTone(visit.outcome)}>{visit.outcome_label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Visits({ family }: { family: boolean }) {
  const { params, change } = useQueryState();
  const query: VisitQuery = {
    outcome: params.get("outcome") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const [typed, setTyped] = useState(query.q ?? "");
  const visits = useVisits(query);
  const data = visits.data;
  const chips = [
    { value: "", label: "All" },
    ...OUTCOMES.map((o) => ({ value: o.value, label: o.label })),
  ];
  return (
    <div className="flex flex-col gap-6">
      {data && !family && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Today" value={String(data.summary.today)} />
          <StatCard
            label="Sent home or referred"
            value={String(data.summary.sent_home_or_referred)}
            bar={data.summary.sent_home_or_referred > 0 ? "gold" : "ink"}
          />
          <StatCard label="All visits" value={String(data.summary.total)} />
        </div>
      )}
      <section aria-label="Visits" className="rounded-2xl border border-line bg-surface-raised p-5">
        {!family && (
          <div className="mb-5 flex flex-wrap items-end gap-4">
            <form
              role="search"
              className="relative min-w-60 flex-1"
              onSubmit={(event) => {
                event.preventDefault();
                change({ q: typed.trim(), page: "" });
              }}
            >
              <label htmlFor="visits-q" className="sr-only">
                Find a student
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
              />
              <Input
                id="visits-q"
                type="search"
                className="ps-11"
                placeholder="Student name or admission number"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                onBlur={() => change({ q: typed.trim(), page: "" })}
              />
            </form>
            <FilterChips
              label="Outcome"
              chips={chips}
              value={query.outcome ?? ""}
              onChange={(value) => change({ outcome: value, page: "" })}
            />
          </div>
        )}
        {visits.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : visits.isError ? (
          <Alert tone="danger" role="alert">
            {visits.error.message}
          </Alert>
        ) : visits.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {family
              ? "When the school shares a sick-bay visit about your child, it appears here and you’re told."
              : "No visits match."}
          </p>
        ) : (
          <>
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <caption className="sr-only">Sick-bay visits</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>When</th>
                    <th className={th}>Student</th>
                    <th className={th}>Complaint</th>
                    <th className={th}>Outcome</th>
                    <th className={th}>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visits.data.results.map((visit) => (
                    <tr key={visit.id} className="border-b border-line last:border-0">
                      <td className={td}>{stamp(visit.visited_at)}</td>
                      <td className={td}>
                        <span className="font-bold">{visit.student.full_name}</span>
                        <span className="block text-ink-soft">{visit.student.class_name}</span>
                      </td>
                      <td className={td}>{visit.complaint}</td>
                      <td className={td}>
                        <Badge tone={outcomeTone(visit.outcome)}>{visit.outcome_label}</Badge>
                      </td>
                      <td className={cn(td, "text-right")}>
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/health/visits/${visit.id}`}>
                            {visit.can_change ? "Edit" : "Open"}
                            <span className="sr-only">{` ${visit.student.full_name}`}</span>
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visits.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={visits.data.page}
                pageSize={visits.data.page_size}
                count={visits.data.count}
                totalPages={visits.data.total_pages}
                noun="visits"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Alerts() {
  const { params, change } = useQueryState();
  const classId = params.get("class") ?? "";
  const classes = useClasses({});
  const alerts = useHealthAlerts(classId, true);
  const classList = classes.data?.results ?? [];
  return (
    <section
      aria-label="Health alerts"
      className="rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="font-sans text-body-sm text-ink-soft">
          Students with allergies or conditions on file. Health details are edited on each student’s
          profile.
        </p>
        {classList.length > 0 && (
          <NativeSelect
            aria-label="Class"
            className="w-auto min-w-40"
            value={classId}
            onChange={(event) => change({ class: event.target.value })}
          >
            <option value="">Every class</option>
            {classList.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </div>
      <div className="mt-5">
        {alerts.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : alerts.isError ? (
          <Alert tone="danger" role="alert">
            {alerts.error.message}
          </Alert>
        ) : alerts.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            No allergies or conditions on file.
          </p>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[44rem]">
              <caption className="sr-only">Health alerts</caption>
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Student</th>
                  <th className={th}>Allergies</th>
                  <th className={th}>Conditions</th>
                  <th className={th}>Blood group</th>
                  <th className={th}>Emergency phone</th>
                </tr>
              </thead>
              <tbody>
                {alerts.data.results.map((row) => (
                  <tr key={row.student.id} className="border-b border-line last:border-0">
                    <td className={td}>
                      <Link
                        href={`/students/${row.student.id}`}
                        className="font-bold underline-offset-2 hover:underline"
                      >
                        {row.student.full_name}
                      </Link>
                      <span className="block text-ink-soft">{row.student.class_name}</span>
                    </td>
                    <td className={cn(td, "font-bold text-danger-ink")}>{row.allergies || "—"}</td>
                    <td className={td}>{row.conditions || "—"}</td>
                    <td className={td}>{row.blood_group || "—"}</td>
                    <td className={td}>
                      {row.emergency_phone ? (
                        <a href={`tel:${row.emergency_phone}`} className="underline">
                          {row.emergency_phone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function Health() {
  const { account, can } = useSession();
  const { params, change } = useQueryState();
  const family = account.role.kind !== "staff";
  const tab = !family && params.get("tab") === "alerts" ? "alerts" : "visits";
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title={family ? "Sick bay" : "Health"}
        description={
          family
            ? "Sick-bay visits the school has shared about your children."
            : "Sick-bay visits, and the students with allergies or conditions."
        }
        actions={
          !family && can("health", "create") ? (
            <Button asChild>
              <Link href="/health/visits/new">
                <Plus aria-hidden="true" /> Record visit
              </Link>
            </Button>
          ) : undefined
        }
      />
      {!family && (
        <nav aria-label="Health" className="tab-strip mb-6">
          <ul className="flex min-w-max gap-2">
            {(
              [
                ["visits", "Sick-bay visits"],
                ["alerts", "Health alerts"],
              ] as const
            ).map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  aria-current={tab === key ? "page" : undefined}
                  onClick={() => change({ tab: key === "visits" ? "" : key, page: "" })}
                  className={cn(
                    "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                    tab === key
                      ? "border-accent font-bold text-ink"
                      : "border-transparent text-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {tab === "alerts" ? <Alerts /> : <Visits family={family} />}
    </>
  );
}

/** Health (/health): sick-bay visits and health alerts; families see shared visits. */
export function HealthPage() {
  return (
    <RequiresAccess module="health">
      <Health />
    </RequiresAccess>
  );
}
