"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import {
  CalendarOff,
  Download,
  Ellipsis,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserRoundX,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { PhotoAvatar } from "@/features/photos/photo";
import { useRoles } from "@/features/settings/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useDepartments, useStaffCounts, useStaffList, type StaffRow } from "./api";
import { StatusDialog, type StatusChange } from "./status-dialog";
import {
  rowStatus,
  STAFF_TABS,
  staffFiltersFrom,
  staffQuery,
  staffSearch,
  type StaffFilters,
} from "./staff-form";

function RowMenu({
  row,
  canEdit,
  onStatus,
}: {
  row: StaffRow;
  canEdit: boolean;
  onStatus: (status: StatusChange["status"]) => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">{`Actions for ${row.full_name}`}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => router.push(`/staff/${row.id}`)}>
          <Eye aria-hidden="true" /> View profile
        </DropdownMenuItem>
        {canEdit && row.status !== "former" && (
          <DropdownMenuItem onSelect={() => router.push(`/staff/${row.id}/edit`)}>
            <Pencil aria-hidden="true" /> Edit
          </DropdownMenuItem>
        )}
        {canEdit && row.status === "active" && (
          <DropdownMenuItem onSelect={() => onStatus("on_leave")}>
            <CalendarOff aria-hidden="true" /> Mark as on leave
          </DropdownMenuItem>
        )}
        {canEdit && row.status !== "active" && (
          <DropdownMenuItem onSelect={() => onStatus("active")}>
            <RotateCcw aria-hidden="true" />{" "}
            {row.status === "former" ? "Bring back" : "Back from leave"}
          </DropdownMenuItem>
        )}
        {canEdit && row.status !== "former" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger" onSelect={() => onStatus("former")}>
              <UserRoundX aria-hidden="true" /> Mark as former staff
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";

function StaffList() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = staffFiltersFrom(params);
  const query = staffQuery(filters);
  const list = useStaffList({ ...query, page: filters.page > 1 ? filters.page : undefined });
  const counts = useStaffCounts();
  const departments = useDepartments(can("academic_setup"));
  const roles = useRoles(can("roles"));
  const [changing, setChanging] = useState<StatusChange | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Partial<StaffFilters>) => {
      const merged = { ...staffFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${staffSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((q: string) => change({ q }), [change]);
  const [q, setQ] = useSearchBox(filters.q, applySearch);

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/staff/export/", query, "staff.csv");
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  const rows = list.data?.results ?? [];
  const figures = counts.data;
  const staffRoles = (roles.data ?? []).filter((role) => role.kind === "staff");

  return (
    <>
      <PageHeader
        eyebrow="Academics / Staff"
        title="Teachers & staff"
        description={
          figures
            ? `${count(figures.staff)} staff · ${count(figures.teaching)} teaching · ${count(figures.non_teaching)} non-teaching`
            : undefined
        }
        actions={
          <>
            {can("staff", "export") && (
              <Button
                variant="outline"
                loading={exporting}
                loadingText="Preparing…"
                onClick={() => void exportCsv()}
              >
                <Download aria-hidden="true" /> Export
              </Button>
            )}
            {can("staff", "create") && (
              <Button asChild>
                <Link href="/staff/new">
                  <Plus aria-hidden="true" /> Add staff
                </Link>
              </Button>
            )}
          </>
        }
      />
      <nav aria-label="Staff lists" className="tab-strip mb-6">
        <ul className="flex min-w-max gap-2">
          {STAFF_TABS.map((tab) => (
            <li key={tab.key}>
              <Link
                href={`${pathname}${staffSearch({ ...filters, tab: tab.key, page: 1 })}`}
                scroll={false}
                aria-current={tab.key === filters.tab ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center gap-2 border-b-2 px-3 font-sans text-body-sm",
                  tab.key === filters.tab
                    ? "border-accent font-bold text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                {tab.label}
                {figures && (
                  <span className="text-caption text-muted">{count(figures[tab.count])}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-6">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>
        <section
          aria-label="Staff"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-60 flex-1">
              <label htmlFor="staff-search" className="sr-only">
                Search staff
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
              />
              <Input
                id="staff-search"
                type="search"
                className="ps-11"
                placeholder="Search by name, staff ID or email"
                value={q}
                onChange={(event) => setQ(event.target.value)}
              />
            </div>
            {departments.data && (
              <div className="flex flex-col gap-1">
                <label htmlFor="staff-department" className="font-sans text-label text-muted">
                  Department
                </label>
                <NativeSelect
                  id="staff-department"
                  className="w-auto min-w-40"
                  value={filters.department}
                  onChange={(event) => change({ department: event.target.value })}
                >
                  <option value="">All</option>
                  {departments.data.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {staffRoles.length > 0 && (
              <div className="flex flex-col gap-1">
                <label htmlFor="staff-role" className="font-sans text-label text-muted">
                  Role
                </label>
                <NativeSelect
                  id="staff-role"
                  className="w-auto min-w-36"
                  value={filters.role}
                  onChange={(event) => change({ role: event.target.value })}
                >
                  <option value="">All</option>
                  {staffRoles.map((role) => (
                    <option key={role.key} value={role.key}>
                      {role.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </div>

          {list.isPending ? (
            <div role="status" aria-label="Loading staff" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : list.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load the staff">
              {list.error.message}
            </Alert>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {filters.q || filters.department || filters.role
                ? "Nobody matches these filters."
                : "Nobody here yet."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[52rem] border-collapse text-left font-sans">
                <caption className="sr-only">Teachers and staff</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {["Name", "Staff ID", "Role", "Department", "Status"].map((name) => (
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
                    const status = rowStatus(row);
                    return (
                      <tr key={row.id} className="border-b border-line last:border-0">
                        <td className={td}>
                          <Link href={`/staff/${row.id}`} className="group flex items-center gap-3">
                            <PhotoAvatar name={row.full_name} colorKey={row.id} src={row.photo} />
                            <span className="min-w-0">
                              <span className="block font-semibold group-hover:underline">
                                {[row.title, row.full_name].filter(Boolean).join(" ")}
                              </span>
                              <span className="block text-caption text-muted">
                                {row.position || row.staff_type_label}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className={`${td} text-ink-soft`}>{row.staff_id}</td>
                        <td className={td}>
                          {row.role ? (
                            <span className="font-semibold">{row.role.name}</span>
                          ) : (
                            <span className="text-muted">No sign-in</span>
                          )}
                        </td>
                        <td className={`${td} text-ink-soft`}>{row.department?.name ?? "—"}</td>
                        <td className={td}>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td className={`${td} text-right`}>
                          <RowMenu
                            row={row}
                            // Nobody changes their own status here (the API refuses "former").
                            canEdit={can("staff", "edit") && row.account?.id !== account.id}
                            onStatus={(status) => {
                              setMessage(null);
                              setChanging({ id: row.id, name: row.full_name, status });
                            }}
                          />
                        </td>
                      </tr>
                    );
                  })}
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
              noun="staff"
              onPageChange={(page) => change({ page })}
            />
          )}
        </section>
      </div>
      <StatusDialog
        change={changing}
        onOpenChange={(open) => {
          if (!open) setChanging(null);
        }}
        onDone={setMessage}
      />
    </>
  );
}

/** Teachers & staff (05/04). */
export function StaffPage() {
  return (
    <RequiresAccess module="staff">
      <StaffList />
    </RequiresAccess>
  );
}
