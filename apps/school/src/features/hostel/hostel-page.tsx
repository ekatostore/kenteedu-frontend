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
import { useConfirm } from "@repo/ui/confirm";
import { BedDouble, ClipboardCheck, DoorOpen, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

import {
  useBoarders,
  useEndStay,
  useExeats,
  useHostels,
  useMyBoarding,
  type Boarder,
  type Hostel,
  type HostelOverview,
  type Person,
} from "./api";
import { BoarderDialog, ExeatDialog, HostelDialog, failureText } from "./dialogs";
import { ExeatTable, card, td, th } from "./exeats";
import { exeatBadge, feeText, moment } from "./hostel";

type Tab = "hostels" | "boarders" | "exeats";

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

export function staffLine(person: Person | null) {
  if (!person) return "Not set";
  return person.phone ? `${person.full_name} · ${person.phone}` : person.full_name;
}

/** The hostels this person may grant exeats in and take the roll call for. */
export function runnable(overview: HostelOverview): Hostel[] {
  return overview.hostels.filter(
    (hostel) => hostel.active && (overview.manages || hostel.on_staff),
  );
}

function SearchBox({
  id,
  value,
  onSearch,
}: {
  id: string;
  value: string;
  onSearch: (value: string) => void;
}) {
  const [typed, setTyped] = useState(value);
  return (
    <form
      role="search"
      className="relative min-w-60 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(typed.trim());
      }}
    >
      <label htmlFor={id} className="sr-only">
        Student name or admission number
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
      />
      <Input
        id={id}
        type="search"
        className="ps-11"
        placeholder="Student name or admission number"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => onSearch(typed.trim())}
      />
    </form>
  );
}

// --- hostels --------------------------------------------------------------------------------

function HostelCards({ overview }: { overview: HostelOverview }) {
  const office = overview.manages;
  if (overview.hostels.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        {office ? "No hostels yet. Add the first one." : "No hostels to show."}
      </p>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {overview.hostels.map((hostel) => {
        const full = (hostel.beds ?? 0) > 0 && (hostel.boarders ?? 0) > (hostel.beds ?? 0);
        return (
          <li key={hostel.id} className={cn(card, "flex flex-col gap-3")}>
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/hostel/${hostel.id}`}
                className="font-sans text-title text-ink underline-offset-2 hover:underline"
              >
                {hostel.name}
              </Link>
              {!hostel.active ? (
                <Badge>Not in use</Badge>
              ) : hostel.on_staff ? (
                <Badge tone="info">Your hostel</Badge>
              ) : null}
            </div>
            <dl className="grid gap-1 font-sans text-body-sm">
              <div className="flex gap-2">
                <dt className="text-muted">For</dt>
                <dd className="text-ink">{hostel.gender_label}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">House</dt>
                <dd className="text-ink">{staffLine(hostel.master)}</dd>
              </div>
              {office && (
                <div className="flex gap-2">
                  <dt className="text-muted">Fee</dt>
                  <dd className="text-ink">
                    {feeText(hostel.fee) || "The fee structure’s Boarders amount"}
                  </dd>
                </div>
              )}
            </dl>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
              <Badge tone={full ? "danger" : "neutral"}>
                {`${hostel.boarders ?? 0} of ${hostel.beds ?? 0} beds`}
              </Badge>
              {(office || hostel.on_staff) && hostel.active && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/hostel/${hostel.id}/roll-call`}>
                    <ClipboardCheck aria-hidden="true" /> Roll call
                    <span className="sr-only">{` for ${hostel.name}`}</span>
                  </Link>
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// --- boarders -------------------------------------------------------------------------------

export function BoarderTable({
  boarders,
  hostels,
  office,
  showHostel = true,
}: {
  boarders: Boarder[];
  hostels: Hostel[];
  office: boolean;
  showHostel?: boolean;
}) {
  const confirm = useConfirm();
  const [moving, setMoving] = useState<Boarder | null>(null);
  const end = useEndStay();
  return (
    <>
      {end.isError && (
        <Alert tone="danger" role="alert" className="mb-4">
          {failureText(end.error)}
        </Alert>
      )}
      <div className="relative -mx-3 overflow-x-auto">
        <table className="w-full min-w-[36rem]">
          <caption className="sr-only">Boarders</caption>
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Student</th>
              {showHostel && <th className={th}>Hostel</th>}
              <th className={th}>Room · bed</th>
              {office && (
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {boarders.map((boarder) => (
              <tr key={boarder.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <Link
                    href={`/students/${boarder.student.id}?tab=hostel`}
                    className="font-bold underline-offset-2 hover:underline"
                  >
                    {boarder.student.full_name}
                  </Link>
                  <span className="block text-ink-soft">
                    {[boarder.student.class_name, boarder.student.admission_number]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </td>
                {showHostel && (
                  <td className={td}>
                    <Link
                      href={`/hostel/${boarder.hostel.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {boarder.hostel.name}
                    </Link>
                  </td>
                )}
                <td className={td}>
                  {boarder.room
                    ? [boarder.room.name, boarder.bed ? `bed ${boarder.bed}` : ""]
                        .filter(Boolean)
                        .join(" · ")
                    : "—"}
                </td>
                {office && (
                  <td className={cn(td, "text-right")}>
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setMoving(boarder)}>
                        Move
                        <span className="sr-only">{` ${boarder.student.full_name}`}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={end.isPending && end.variables === boarder.id}
                        onClick={async () => {
                          if (
                            await confirm({
                              title: `${boarder.student.full_name} stops boarding today?`,
                              description: "Invoices already sent stay as they are.",
                              confirmLabel: "Stop boarding",
                            })
                          )
                            end.mutate(boarder.id);
                        }}
                      >
                        End stay
                        <span className="sr-only">{` ${boarder.student.full_name}`}</span>
                      </Button>
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {moving && (
        <BoarderDialog hostels={hostels} boarder={moving} onClose={() => setMoving(null)} />
      )}
    </>
  );
}

function Boarders({ overview }: { overview: HostelOverview }) {
  const { params, change } = useQueryState();
  const query = {
    hostel: params.get("hostel") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const boarders = useBoarders(query);
  const [adding, setAdding] = useState(false);
  return (
    <section aria-label="Boarders" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          id="boarders-q"
          value={query.q ?? ""}
          onSearch={(q) => change({ q, page: "" })}
        />
        <NativeSelect
          aria-label="Hostel"
          className="w-auto min-w-44"
          value={query.hostel ?? ""}
          onChange={(event) => change({ hostel: event.target.value, page: "" })}
        >
          <option value="">Every hostel</option>
          {overview.hostels.map((hostel) => (
            <option key={hostel.id} value={hostel.id}>
              {hostel.name}
            </option>
          ))}
        </NativeSelect>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" /> Give a bed
        </Button>
      </div>
      <div className="mt-5">
        {boarders.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : boarders.isError ? (
          <Alert tone="danger" role="alert">
            {boarders.error.message}
          </Alert>
        ) : boarders.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {query.q || query.hostel ? "No boarders match." : "No boarders yet."}
          </p>
        ) : (
          <>
            <BoarderTable boarders={boarders.data.results} hostels={overview.hostels} office />
            {boarders.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={boarders.data.page}
                pageSize={boarders.data.page_size}
                count={boarders.data.count}
                totalPages={boarders.data.total_pages}
                noun="boarders"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
      {adding && (
        <BoarderDialog
          hostels={overview.hostels}
          hostelId={query.hostel ?? ""}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  );
}

// --- exeats ---------------------------------------------------------------------------------

const SHOW_CHIPS = [
  { value: "current", label: "Current" },
  { value: "out", label: "Out now" },
  { value: "late", label: "Late" },
  { value: "back", label: "Back" },
  { value: "all", label: "All" },
];

function Exeats({ overview }: { overview: HostelOverview }) {
  const { params, change } = useQueryState();
  const query = {
    show: params.get("show") ?? "current",
    hostel: params.get("hostel") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const exeats = useExeats(query);
  const runs = runnable(overview);
  const [granting, setGranting] = useState(false);
  return (
    <section aria-label="Exeats" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox id="exeats-q" value={query.q ?? ""} onSearch={(q) => change({ q, page: "" })} />
        {overview.hostels.length > 1 && (
          <NativeSelect
            aria-label="Hostel"
            className="w-auto min-w-44"
            value={query.hostel ?? ""}
            onChange={(event) => change({ hostel: event.target.value, page: "" })}
          >
            <option value="">Every hostel</option>
            {overview.hostels.map((hostel) => (
              <option key={hostel.id} value={hostel.id}>
                {hostel.name}
              </option>
            ))}
          </NativeSelect>
        )}
        {runs.length > 0 && (
          <Button onClick={() => setGranting(true)}>
            <DoorOpen aria-hidden="true" /> Grant exeat
          </Button>
        )}
      </div>
      <FilterChips
        label="Show"
        className="mt-4"
        chips={SHOW_CHIPS}
        value={query.show}
        onChange={(value) => change({ show: value === "current" ? "" : value, page: "" })}
      />
      <div className="mt-5">
        {exeats.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : exeats.isError ? (
          <Alert tone="danger" role="alert">
            {exeats.error.message}
          </Alert>
        ) : exeats.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {query.show === "late" ? "Nobody is late back." : "No exeats to show."}
          </p>
        ) : (
          <>
            <ExeatTable exeats={exeats.data.results} runs={runs} />
            {exeats.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={exeats.data.page}
                pageSize={exeats.data.page_size}
                count={exeats.data.count}
                totalPages={exeats.data.total_pages}
                noun="exeats"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
      {granting && (
        <ExeatDialog
          hostels={runs}
          hostelId={query.hostel ?? ""}
          onClose={() => setGranting(false)}
        />
      )}
    </section>
  );
}

// --- families -------------------------------------------------------------------------------

function FamilyBoarding({ parent }: { parent: boolean }) {
  const stays = useMyBoarding(true);
  if (stays.isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (stays.isError)
    return (
      <Alert tone="danger" role="alert">
        {stays.error.message}
      </Alert>
    );
  if (stays.data.results.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        {parent ? "None of your children board at the school." : "You don’t board at the school."}
      </p>
    );
  }
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {stays.data.results.map((stay) => {
        const hostel = stay.hostel_detail;
        return (
          <li key={stay.id} className={cn(card, "flex flex-col gap-4")}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
                <BedDouble aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-title text-ink">
                  {parent ? stay.student.full_name : hostel.name}
                </h2>
                <p className="font-sans text-body-sm text-ink-soft">
                  {[parent ? hostel.name : "", stay.room?.name, stay.bed ? `bed ${stay.bed}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <dl className="grid gap-2 font-sans text-body-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Housemaster or housemistress</dt>
                <dd className="text-ink">{staffLine(hostel.master)}</dd>
              </div>
              {(hostel.staff ?? []).length > 0 && (
                <div>
                  <dt className="text-muted">House staff</dt>
                  <dd className="text-ink">
                    {(hostel.staff ?? []).map((person) => person.full_name).join(", ")}
                  </dd>
                </div>
              )}
            </dl>
            <div>
              <h3 className="font-sans text-label text-ink">Exeats</h3>
              {stay.exeats.length === 0 ? (
                <p className="mt-1 font-sans text-body-sm text-muted">None yet.</p>
              ) : (
                <ul className="mt-2 flex flex-col divide-y divide-line">
                  {stay.exeats.map((exeat) => {
                    const badge = exeatBadge(exeat);
                    return (
                      <li
                        key={exeat.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 font-sans text-body-sm"
                      >
                        <span className="text-ink">
                          {`${moment(exeat.leaves_at)} – ${moment(exeat.due_back_at)}`}
                          <span className="block text-ink-soft">
                            {[exeat.kind_label, exeat.collected_by].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// --- the page -------------------------------------------------------------------------------

function HostelHome() {
  const { account } = useSession();
  const { params, change } = useQueryState();
  const overview = useHostels();
  const [adding, setAdding] = useState(false);
  const family = account.role.kind !== "staff";
  const office = overview.data?.manages ?? false;
  const tabs: { key: Tab; label: string }[] = office
    ? [
        { key: "hostels", label: "Hostels" },
        { key: "boarders", label: "Boarders" },
        { key: "exeats", label: "Exeats" },
      ]
    : [
        { key: "hostels", label: "Hostels" },
        { key: "exeats", label: "Exeats" },
      ];
  const asked = params.get("tab");
  const tab = tabs.find((item) => item.key === asked)?.key ?? "hostels";
  const summary = overview.data?.summary;
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title={family ? "Boarding" : "Hostel"}
        description={
          family
            ? "The hostel, room and house staff, and exeats home."
            : office
              ? "Hostels and rooms, who boards where, exeats and the nightly roll call."
              : "Your hostel’s boarders, exeats and the nightly roll call."
        }
        actions={
          office ? (
            <Button onClick={() => setAdding(true)}>
              <Plus aria-hidden="true" /> Add hostel
            </Button>
          ) : undefined
        }
      />
      {family ? (
        <FamilyBoarding parent={account.role.kind === "parent"} />
      ) : overview.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : overview.isError ? (
        <Alert tone="danger" role="alert">
          {overview.error.message}
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          {summary && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Boarders"
                value={String(summary.boarders)}
                detail={`${summary.hostels} hostels`}
                bar="green"
              />
              <StatCard
                label="Beds free"
                value={String(Math.max(0, summary.beds - summary.boarders))}
                detail={`${summary.beds} beds`}
                bar={summary.boarders > summary.beds ? "red" : "gold"}
              />
              <StatCard label="Out on exeat" value={String(summary.out)} bar="ink" />
              <StatCard
                label="Late back"
                value={String(summary.late)}
                bar={summary.late > 0 ? "red" : "ink"}
              />
            </div>
          )}
          <nav aria-label="Hostel" className="tab-strip">
            <ul className="flex min-w-max gap-2">
              {tabs.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={item.key === tab ? "page" : undefined}
                    onClick={() =>
                      change({
                        tab: item.key === "hostels" ? "" : item.key,
                        q: "",
                        page: "",
                        hostel: "",
                        show: "",
                      })
                    }
                    className={cn(
                      "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                      item.key === tab
                        ? "border-accent font-bold text-ink"
                        : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {tab === "hostels" && <HostelCards overview={overview.data} />}
          {tab === "boarders" && <Boarders key="boarders" overview={overview.data} />}
          {tab === "exeats" && <Exeats key="exeats" overview={overview.data} />}
        </div>
      )}
      {adding && overview.data && (
        <HostelDialog overview={overview.data} onClose={() => setAdding(false)} />
      )}
    </>
  );
}

/** Hostel (/hostel): the office's hostels, boarders and exeats; house staff see their
 * hostel; families their children's boarding. */
export function HostelPage() {
  return (
    <RequiresAccess module="hostel">
      <HostelHome />
    </RequiresAccess>
  );
}
