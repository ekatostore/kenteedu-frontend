"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Download, Ellipsis, Link2, Pencil, Plus, Search, Send } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useGuardians, useGuardianStats, useInviteGuardians, type Guardian } from "./api";
import { EditGuardianDialog, LinkStudentDialog } from "./guardian-dialogs";
import {
  guardianFiltersFrom,
  guardianQuery,
  guardianSearch,
  inviteMessage,
  PORTAL_FILTERS,
  PORTAL_TONE,
  type GuardianFilters,
} from "./guardian-form";

function RowMenu({
  guardian,
  canEdit,
  canLink,
  onEdit,
  onLink,
  onInvite,
}: {
  guardian: Guardian;
  canEdit: boolean;
  canLink: boolean;
  onEdit: () => void;
  onLink: () => void;
  onInvite: () => void;
}) {
  if (!canEdit && !canLink) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">{`Actions for ${guardian.full_name}`}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {canEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil aria-hidden="true" /> Edit details
          </DropdownMenuItem>
        )}
        {canLink && (
          <DropdownMenuItem onSelect={onLink}>
            <Link2 aria-hidden="true" /> Link to a student
          </DropdownMenuItem>
        )}
        {canEdit && guardian.portal.status !== "active" && (
          <DropdownMenuItem onSelect={onInvite}>
            <Send aria-hidden="true" />{" "}
            {guardian.portal.status === "invited" ? "Send the invite again" : "Invite to portal"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";
const box = "size-5 cursor-pointer accent-success";

function GuardianList() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = guardianFiltersFrom(params);
  const query = guardianQuery(filters);
  const list = useGuardians({ ...query, page: filters.page > 1 ? filters.page : undefined });
  const stats = useGuardianStats();
  const invite = useInviteGuardians();
  const canEdit = can("guardians", "edit");
  const canLink = can("guardians", "create") && can("students");

  const [selected, setSelected] = useState<Map<string, string>>(() => new Map());
  const [view, setView] = useState(guardianSearch(filters));
  const [editing, setEditing] = useState<Guardian | null>(null);
  const [linking, setLinking] = useState<Guardian | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "warning"; text: string } | null>(
    null,
  );
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Another page or filter: start the selection again, so nobody is invited unseen.
  const current = guardianSearch(filters);
  if (current !== view) {
    setView(current);
    setSelected(new Map());
  }

  const change = useCallback(
    (next: Partial<GuardianFilters>) => {
      const merged = { ...guardianFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${guardianSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((q: string) => change({ q }), [change]);
  const [q, setQ] = useSearchBox(filters.q, applySearch);

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/guardians/export/", query, "guardians.csv");
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  function sendInvites(names: Map<string, string>) {
    setMessage(null);
    setProblem(null);
    invite.mutate([...names.keys()], {
      onSuccess: (result) => {
        setMessage(inviteMessage(result, names));
        setSelected(new Map());
      },
      onError: (failure) => setProblem(failure.message || FALLBACK_ERROR),
    });
  }

  const rows = list.data?.results ?? [];
  const invitable = rows.filter((row) => row.portal.status !== "active");
  const allPicked = invitable.length > 0 && invitable.every((row) => selected.has(row.id));
  const figures = stats.data;

  function toggle(row: Guardian, on: boolean) {
    setSelected((current) => {
      const next = new Map(current);
      if (on) next.set(row.id, row.full_name);
      else next.delete(row.id);
      return next;
    });
  }

  return (
    <>
      <PageHeader
        eyebrow="Students / Parents & guardians"
        title="Parents & guardians"
        description="One record per phone number, shared by siblings."
        actions={
          <>
            {can("guardians", "export") && (
              <Button
                variant="outline"
                loading={exporting}
                loadingText="Preparing…"
                onClick={() => void exportCsv()}
              >
                <Download aria-hidden="true" /> Export
              </Button>
            )}
            {canLink && (
              <Button asChild>
                <Link href="/guardians/new">
                  <Plus aria-hidden="true" /> Add guardian
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.isPending ? (
            [0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)
          ) : figures ? (
            <>
              <StatCard label="Guardians" value={count(figures.guardians)} />
              <StatCard label="Using the portal" value={count(figures.portal_active)} />
              <StatCard label="Invited, not yet in" value={count(figures.invited)} />
              <StatCard label="Not invited" value={count(figures.not_invited)} />
            </>
          ) : null}
        </div>

        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
        </div>

        <section
          aria-label="Guardians"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-60 flex-1">
              <label htmlFor="guardian-search" className="sr-only">
                Search guardians
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
              />
              <Input
                id="guardian-search"
                type="search"
                className="ps-11"
                placeholder="Search by name, phone, email or a child"
                value={q}
                onChange={(event) => setQ(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="guardian-portal" className="font-sans text-label text-muted">
                Portal
              </label>
              <NativeSelect
                id="guardian-portal"
                className="w-auto min-w-44"
                value={filters.portal}
                onChange={(event) =>
                  change({ portal: event.target.value as GuardianFilters["portal"] })
                }
              >
                <option value="">Everyone</option>
                {PORTAL_FILTERS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {canEdit && selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              <p className="font-sans text-body-sm font-semibold text-ink">
                {selected.size === 1
                  ? "1 guardian selected"
                  : `${count(selected.size)} guardians selected`}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="text-success"
                onClick={() => setSelected(new Map())}
              >
                Clear
              </Button>
              <Button
                size="sm"
                className="ms-auto"
                loading={invite.isPending}
                loadingText="Inviting…"
                onClick={() => sendInvites(selected)}
              >
                <Send aria-hidden="true" /> Invite to portal
              </Button>
            </div>
          )}

          {list.isPending ? (
            <div role="status" aria-label="Loading guardians" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : list.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load the guardians">
              {list.error.message}
            </Alert>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {filters.q || filters.portal
                ? "Nobody matches these filters."
                : "No guardians yet. They’re added when students are enrolled."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[48rem] border-collapse text-left font-sans">
                <caption className="sr-only">Parents and guardians</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {canEdit && (
                      <th scope="col" className={`${th} w-12`}>
                        <input
                          type="checkbox"
                          className={box}
                          aria-label="Select everyone on this page who isn’t using the portal"
                          checked={allPicked}
                          disabled={invitable.length === 0}
                          onChange={(event) => {
                            for (const row of invitable) toggle(row, event.target.checked);
                          }}
                        />
                      </th>
                    )}
                    {["Name", "Children", "Portal"].map((name) => (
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
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-line last:border-0">
                      {canEdit && (
                        <td className={td}>
                          {row.portal.status !== "active" && (
                            <input
                              type="checkbox"
                              className={box}
                              aria-label={`Select ${row.full_name}`}
                              checked={selected.has(row.id)}
                              onChange={(event) => toggle(row, event.target.checked)}
                            />
                          )}
                        </td>
                      )}
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <Avatar name={row.full_name} colorKey={row.id} />
                          <span className="min-w-0">
                            <span className="block font-semibold">{row.full_name}</span>
                            <span className="block text-caption text-muted">
                              {[row.phone, row.email].filter(Boolean).join(" · ") ||
                                "No contact details"}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className={td}>
                        {row.children.length === 0 ? (
                          <span className="text-muted">—</span>
                        ) : (
                          <ul className="flex flex-wrap gap-1.5">
                            {row.children.map((child) => (
                              <li key={child.id}>
                                <Link
                                  href={`/students/${child.id}`}
                                  className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-3 text-caption text-ink hover:underline"
                                >
                                  {child.relationship
                                    ? `${child.name} (${child.relationship})`
                                    : child.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td className={td}>
                        <Badge tone={PORTAL_TONE[row.portal.status] ?? "neutral"}>
                          {row.portal.label || row.portal.status}
                        </Badge>
                      </td>
                      <td className={`${td} text-right`}>
                        <RowMenu
                          guardian={row}
                          canEdit={canEdit}
                          canLink={canLink}
                          onEdit={() => {
                            setMessage(null);
                            setEditing(row);
                          }}
                          onLink={() => {
                            setMessage(null);
                            setLinking(row);
                          }}
                          onInvite={() => sendInvites(new Map([[row.id, row.full_name]]))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.data && list.data.count > 0 && (
            <Pagination
              page={list.data.page}
              pageSize={list.data.page_size}
              count={list.data.count}
              totalPages={list.data.total_pages}
              noun="guardians"
              onPageChange={(page) => change({ page })}
            />
          )}
        </section>
      </div>

      <EditGuardianDialog
        guardian={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onDone={(text) => setMessage({ tone: "success", text })}
      />
      <LinkStudentDialog
        guardian={linking}
        onOpenChange={(open) => {
          if (!open) setLinking(null);
        }}
        onDone={(text) => setMessage({ tone: "success", text })}
      />
    </>
  );
}

/** Parents & guardians (05/06). */
export function GuardiansPage() {
  return (
    <RequiresAccess module="guardians">
      <GuardianList />
    </RequiresAccess>
  );
}
