"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Switch } from "@repo/ui/switch";
import { ListChecks, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth, longDate } from "@/lib/format";

import {
  useDeleteType,
  useDisciplineOptions,
  useIncidents,
  useSaveType,
  type DisciplineOptions,
  type Incident,
  type IncidentQuery,
} from "./api";
import { actionTone, STATUS_TONE, suspensionText } from "./discipline";

const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";

const STATUS_CHIPS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
];

/** A student's records, for the Discipline tab of their profile. */
export function StudentIncidents({ studentId, name }: { studentId: string; name: string }) {
  const { can } = useSession();
  const list = useIncidents({ student: studentId });
  return (
    <section
      aria-label="Discipline"
      className="rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">Discipline</h2>
        {can("discipline", "create") && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/discipline/new?student=${studentId}&name=${encodeURIComponent(name)}`}>
              <Plus aria-hidden="true" /> Record incident
            </Link>
          </Button>
        )}
      </div>
      <div className="mt-4">
        {list.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert">
            {list.error.message}
          </Alert>
        ) : list.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">No records.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {list.data.results.map((incident) => (
              <li key={incident.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col font-sans">
                  <Link
                    href={`/discipline/${incident.id}`}
                    className="text-body font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {incident.incident_type.name}
                  </Link>
                  <span className="text-body-sm text-ink-soft">
                    {longDate(incident.occurred_on)}
                  </span>
                </span>
                <Badge tone={actionTone(incident.action)}>{incident.action_label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function TypesDialog({
  options,
  open,
  onOpenChange,
}: {
  options: DisciplineOptions;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveType();
  const remove = useDeleteType();
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState("minor");
  const problem = save.error ?? remove.error;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          save.reset();
          remove.reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Incident types"
        description="What teachers choose from. A type already used can only be switched off."
      >
        <DialogBody>
          {problem && (
            <Alert tone="danger" role="alert">
              {problem instanceof ApiError ? problem.message || FALLBACK_ERROR : FALLBACK_ERROR}
            </Alert>
          )}
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {options.types.map((kind) => (
              <li key={kind.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <span
                  className={cn(
                    "min-w-0 flex-1 font-sans text-body-sm",
                    kind.active ? "text-ink" : "text-muted line-through",
                  )}
                >
                  {kind.name}
                </span>
                <NativeSelect
                  aria-label={`How serious: ${kind.name}`}
                  className="min-h-10 w-auto"
                  value={kind.severity}
                  onChange={(event) =>
                    save.mutate({ id: kind.id, body: { severity: event.target.value } })
                  }
                >
                  <option value="minor">Minor</option>
                  <option value="serious">Serious</option>
                </NativeSelect>
                <Switch
                  label={`${kind.name} in use`}
                  checked={kind.active}
                  onCheckedChange={(checked) =>
                    save.mutate({ id: kind.id, body: { active: checked } })
                  }
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger-ink"
                  onClick={() => remove.mutate(kind.id)}
                >
                  <Trash2 aria-hidden="true" />
                  <span className="sr-only">{`Delete ${kind.name}`}</span>
                </Button>
              </li>
            ))}
          </ul>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) return;
              save.mutate(
                { body: { name: name.trim(), severity } },
                { onSuccess: () => setName("") },
              );
            }}
          >
            <label className="flex min-w-48 flex-1 flex-col gap-1 font-sans text-label text-ink-soft">
              New type
              <Input
                value={name}
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <NativeSelect
              aria-label="How serious"
              className="w-auto"
              value={severity}
              onChange={(event) => setSeverity(event.target.value)}
            >
              <option value="minor">Minor</option>
              <option value="serious">Serious</option>
            </NativeSelect>
            <Button type="submit" variant="outline" loading={save.isPending} loadingText="Adding…">
              Add
            </Button>
          </form>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FamilyList() {
  const list = useIncidents({});
  if (list.isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (list.isError)
    return (
      <Alert tone="danger" role="alert">
        {list.error.message}
      </Alert>
    );
  if (list.data.results.length === 0)
    return (
      <Alert tone="info" title="Nothing shared with you">
        When the school shares a behaviour record about your child, it appears here and you’re told.
      </Alert>
    );
  return (
    <ul className="flex flex-col gap-3">
      {list.data.results.map((incident) => (
        <li key={incident.id}>
          <Link
            href={`/discipline/${incident.id}`}
            className="hover-tint flex flex-col gap-1 rounded-2xl border border-line bg-surface-raised p-5 font-sans"
          >
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-body font-bold text-ink">
                {`${incident.student.full_name} · ${incident.incident_type.name}`}
              </span>
              <Badge tone={actionTone(incident.action)}>{incident.action_label}</Badge>
            </span>
            <span className="text-body-sm text-ink-soft">
              {[
                longDate(incident.occurred_on),
                suspensionText(incident.suspended_from, incident.suspended_until),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function StaffList({ options }: { options: DisciplineOptions }) {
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
      query.delete("recorded");
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const query: IncidentQuery = {
    status: params.get("status") ?? undefined,
    type: params.get("type") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const [typed, setTyped] = useState(query.q ?? "");
  const list = useIncidents(query);
  const summary = list.data?.summary;
  const recorded = params.get("recorded");

  return (
    <div className="flex flex-col gap-6">
      {recorded && <Alert tone="success">{`${recorded} records saved.`}</Alert>}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Records this term"
            value={String(summary.total)}
            detail={`${summary.students} students`}
          />
          <StatCard
            label="Open"
            value={String(summary.open)}
            bar={summary.open > 0 ? "gold" : "ink"}
          />
          <StatCard label="Serious" value={String(summary.serious)} />
          <StatCard
            label="Suspensions"
            value={String(summary.suspensions)}
            bar={summary.suspensions > 0 ? "red" : "ink"}
          />
        </div>
      )}
      <section
        aria-label="Records"
        className="rounded-2xl border border-line bg-surface-raised p-5"
      >
        <div className="flex flex-wrap items-end gap-4">
          <form
            role="search"
            className="relative min-w-60 flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              change({ q: typed.trim(), page: "" });
            }}
          >
            <label htmlFor="discipline-q" className="sr-only">
              Search records
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id="discipline-q"
              type="search"
              className="ps-11"
              placeholder="Student name, admission number or words"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={() => change({ q: typed.trim(), page: "" })}
            />
          </form>
          <NativeSelect
            aria-label="Type"
            className="w-auto min-w-40"
            value={query.type ?? ""}
            onChange={(event) => change({ type: event.target.value, page: "" })}
          >
            <option value="">Every type</option>
            {options.types.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.name}
              </option>
            ))}
          </NativeSelect>
          <FilterChips
            label="Status"
            chips={STATUS_CHIPS}
            value={query.status ?? ""}
            onChange={(value) => change({ status: value, page: "" })}
          />
        </div>
        <div className="mt-5">
          {list.isPending ? (
            <Skeleton className="h-48 rounded-xl" />
          ) : list.isError ? (
            <Alert tone="danger" role="alert">
              {list.error.message}
            </Alert>
          ) : list.data.results.length === 0 ? (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              No records this term.
            </p>
          ) : (
            <>
              <div className="relative -mx-3 overflow-x-auto">
                <table className="w-full min-w-[46rem]">
                  <caption className="sr-only">Discipline records</caption>
                  <thead>
                    <tr className="border-b border-line">
                      <th className={th}>Day</th>
                      <th className={th}>Student</th>
                      <th className={th}>What happened</th>
                      <th className={th}>Action</th>
                      <th className={th}>Status</th>
                      <th className={th}>
                        <span className="sr-only">Open</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.results.map((incident: Incident) => (
                      <tr key={incident.id} className="border-b border-line last:border-0">
                        <td className={td}>{dayMonth(incident.occurred_on)}</td>
                        <td className={td}>
                          <span className="font-bold">{incident.student.full_name}</span>
                          <span className="block text-ink-soft">{incident.student.class_name}</span>
                        </td>
                        <td className={td}>
                          {incident.incident_type.name}
                          {incident.incident_type.severity === "serious" && (
                            <Badge tone="danger" className="ms-2">
                              Serious
                            </Badge>
                          )}
                        </td>
                        <td className={td}>
                          <Badge tone={actionTone(incident.action)}>{incident.action_label}</Badge>
                        </td>
                        <td className={td}>
                          <Badge tone={STATUS_TONE[incident.status] ?? "neutral"}>
                            {incident.status === "resolved" ? "Resolved" : "Open"}
                          </Badge>
                        </td>
                        <td className={cn(td, "text-right")}>
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/discipline/${incident.id}`}>
                              {incident.can_change ? "Edit" : "Open"}
                              <span className="sr-only">{` ${incident.student.full_name}`}</span>
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {list.data.total_pages > 1 && (
                <Pagination
                  className="mt-4"
                  page={list.data.page}
                  pageSize={list.data.page_size}
                  count={list.data.count}
                  totalPages={list.data.total_pages}
                  noun="records"
                  onPageChange={(next) => change({ page: String(next) })}
                />
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Discipline() {
  const { account } = useSession();
  const options = useDisciplineOptions();
  const [typesOpen, setTypesOpen] = useState(false);
  const family = account.role.kind !== "staff";
  const data = options.data;
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title={family ? "Behaviour" : "Discipline"}
        description={
          family
            ? "Records the school has shared about your children."
            : "Incidents, the action taken and what parents are told."
        }
        actions={
          !family && data ? (
            <div className="flex flex-wrap gap-2">
              {data.manages && (
                <Button variant="outline" onClick={() => setTypesOpen(true)}>
                  <ListChecks aria-hidden="true" /> Incident types
                </Button>
              )}
              {data.can_record && (
                <Button asChild>
                  <Link href="/discipline/new">
                    <Plus aria-hidden="true" /> Record incident
                  </Link>
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      {family ? (
        <FamilyList />
      ) : options.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : options.isError ? (
        <Alert tone="danger" role="alert">
          {options.error.message}
        </Alert>
      ) : (
        <StaffList options={options.data} />
      )}
      {data?.manages && <TypesDialog options={data} open={typesOpen} onOpenChange={setTypesOpen} />}
    </>
  );
}

/** Discipline (/discipline): the term's records for staff, shared records for families. */
export function DisciplinePage() {
  return (
    <RequiresAccess module="discipline">
      <Discipline />
    </RequiresAccess>
  );
}
