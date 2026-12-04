"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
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
import { StatCard } from "@repo/ui/stat-card";
import {
  ArrowUpRight,
  Download,
  Ellipsis,
  Eye,
  IdCard,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Upload,
  UserRoundX,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { PhotoAvatar } from "@/features/photos/photo";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { cedis, count, toAmount } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useClassOptions, useStudents, useStudentStats, type StudentRow } from "./api";
import {
  STATUS_FILTERS,
  STATUS_TONE,
  attendanceText,
  messageSearch,
  studentFiltersFrom,
  studentQuery,
  studentSearch,
  type StudentFilters,
} from "./filters";
import { LeaveDialog, RestoreDialog, type LeavingStudent } from "./leave-dialog";

function percent(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}

function Stats() {
  const stats = useStudentStats();
  if (stats.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (stats.isError) return null;
  const figures = stats.data;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Enrolled"
        value={count(figures.enrolled)}
        detail={`${count(figures.girls)} girls · ${count(figures.boys)} boys`}
        bar="green"
      />
      <StatCard
        label="New this term"
        value={count(figures.new_this_term)}
        detail={figures.pending > 0 ? `${count(figures.pending)} pending` : "None pending"}
        bar="gold"
      />
      <StatCard
        label="Average attendance"
        value={percent(figures.average_attendance)}
        detail="This term"
        bar="ink"
      />
      <StatCard
        label="Withdrawn / transferred"
        value={count(figures.left)}
        detail="Kept in records"
        bar="red"
      />
    </div>
  );
}

function leaving(student: StudentRow): LeavingStudent {
  return {
    id: student.id,
    full_name: student.full_name,
    admission_number: student.admission_number,
    class_name: student.school_class?.name ?? "",
  };
}

function RowMenu({
  student,
  canEdit,
  onLeave,
  onRestore,
}: {
  student: StudentRow;
  canEdit: boolean;
  onLeave: () => void;
  onRestore: () => void;
}) {
  const router = useRouter();
  const left = student.status === "transferred" || student.status === "withdrawn";
  const live = student.status === "active" || student.status === "pending";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
        <Ellipsis aria-hidden="true" className="size-5" />
        <span className="sr-only">{`Actions for ${student.full_name}`}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => router.push(`/students/${student.id}`)}>
          <Eye aria-hidden="true" /> View profile
        </DropdownMenuItem>
        {canEdit && live && (
          <DropdownMenuItem onSelect={() => router.push(`/students/${student.id}/edit`)}>
            <Pencil aria-hidden="true" /> Edit
          </DropdownMenuItem>
        )}
        {canEdit && left && (
          <DropdownMenuItem onSelect={onRestore}>
            <RotateCcw aria-hidden="true" /> Restore
          </DropdownMenuItem>
        )}
        {canEdit && live && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger" onSelect={onLeave}>
              <UserRoundX aria-hidden="true" /> Transfer or withdraw
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";

function StudentsList() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = studentFiltersFrom(params);
  const query = studentQuery(filters);
  const students = useStudents({ ...query, page: filters.page > 1 ? filters.page : undefined });
  const classes = useClassOptions();
  const [leavingStudent, setLeaving] = useState<LeavingStudent | null>(null);
  const [restoring, setRestoring] = useState<LeavingStudent | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProblem, setExportProblem] = useState<string | null>(null);
  // Promotion needs students.edit and a whole-school view (the API's rule).
  const canPromote = can("students", "edit") && account.role.data_scope === "all";

  const change = useCallback(
    (next: Partial<StudentFilters>) => {
      const merged = { ...studentFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${studentSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((q: string) => change({ q }), [change]);
  const [q, setQ] = useSearchBox(filters.q, applySearch);

  const canEdit = can("students", "edit");

  async function exportCsv() {
    setExporting(true);
    setExportProblem(null);
    try {
      await downloadFile("v1/students/export/", query, "students.csv");
    } catch (failure) {
      setExportProblem(
        failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR,
      );
    } finally {
      setExporting(false);
    }
  }

  const rows = students.data?.results ?? [];
  const columns = students.data?.columns ?? { attendance: false, fees: false };
  // "Message guardians" (G4): the office, through the announcement composer.
  const canMessage = can("announcements", "create") && account.role.data_scope === "all";
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const chosen = rows.filter((row) => picked.has(row.id) && row.status === "active");
  const allPicked = rows.length > 0 && rows.every((row) => picked.has(row.id));
  const pick = (id: string, on: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const term = account.calendar
    ? `${account.calendar.year.short_name || account.calendar.year.name} ${account.calendar.term?.name ?? ""}`.trim()
    : "";

  return (
    <>
      <PageHeader
        eyebrow="Academics / Students"
        title="Students"
        description={
          students.data &&
          filters.status === "active" &&
          !filters.q &&
          !filters.class &&
          !filters.gender
            ? [`${count(students.data.count)} enrolled`, term].filter(Boolean).join(" · ")
            : term || undefined
        }
        actions={
          <>
            {can("students", "create") && (
              <Button asChild variant="outline">
                <Link href="/students/import">
                  <Upload aria-hidden="true" /> Import
                </Link>
              </Button>
            )}
            {can("students", "export") && (
              <Button
                variant="outline"
                loading={exporting}
                loadingText="Preparing…"
                onClick={() => void exportCsv()}
              >
                <Download aria-hidden="true" /> Export
              </Button>
            )}
            {(canPromote || can("students", "export")) && (
              <DropdownMenu>
                <DropdownMenuTrigger className="hover-tint inline-flex min-h-12 items-center gap-2 rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink">
                  <Ellipsis aria-hidden="true" className="size-5" /> More
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {canPromote && (
                    <DropdownMenuItem onSelect={() => router.push("/students/promote")}>
                      <ArrowUpRight aria-hidden="true" /> Promote students
                    </DropdownMenuItem>
                  )}
                  {can("students", "export") && (
                    <DropdownMenuItem onSelect={() => router.push("/students/id-cards")}>
                      <IdCard aria-hidden="true" /> Print ID cards
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {can("students", "create") && (
              <Button asChild>
                <Link href="/students/new">
                  <Plus aria-hidden="true" /> Add student
                </Link>
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <Stats />
        {exportProblem && (
          <Alert tone="danger" role="alert">
            {exportProblem}
          </Alert>
        )}
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>

        <section
          aria-label="Students"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-60 flex-1">
              <label htmlFor="students-search" className="sr-only">
                Search by name or admission number
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
              />
              <Input
                id="students-search"
                type="search"
                className="ps-11"
                placeholder="Search by name or admission number"
                value={q}
                onChange={(event) => setQ(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="students-class" className="font-sans text-label text-muted">
                Class
              </label>
              <NativeSelect
                id="students-class"
                className="w-auto min-w-40"
                value={filters.class}
                onChange={(event) => change({ class: event.target.value })}
              >
                <option value="">All classes</option>
                {(classes.data ?? []).map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="students-status" className="font-sans text-label text-muted">
                Status
              </label>
              <NativeSelect
                id="students-status"
                className="w-auto min-w-40"
                value={filters.status}
                onChange={(event) => change({ status: event.target.value })}
              >
                {STATUS_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="students-gender" className="font-sans text-label text-muted">
                Gender
              </label>
              <NativeSelect
                id="students-gender"
                className="w-auto min-w-32"
                value={filters.gender}
                onChange={(event) =>
                  change({ gender: event.target.value as StudentFilters["gender"] })
                }
              >
                <option value="">All</option>
                <option value="female">Girls</option>
                <option value="male">Boys</option>
              </NativeSelect>
            </div>
          </div>

          {students.isPending ? (
            <div role="status" aria-label="Loading students" className="flex flex-col gap-3">
              {[0, 1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : students.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load the students">
              <div className="flex flex-col items-start gap-2">
                <p>{students.error.message}</p>
                <Button size="sm" variant="outline" onClick={() => void students.refetch()}>
                  Try again
                </Button>
              </div>
            </Alert>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {studentSearch(filters)
                ? "No students match these filters."
                : "No students yet. Add your first student."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              {canMessage && chosen.length > 0 && (
                <div className="mx-3 mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface-sunken px-4 py-3 font-sans text-body-sm text-ink">
                  <span className="font-bold">{`${count(chosen.length)} chosen`}</span>
                  <Button
                    size="sm"
                    onClick={() =>
                      router.push(`/announcements/new${messageSearch(chosen.map((row) => row.id))}`)
                    }
                  >
                    <MessageSquare aria-hidden="true" /> Message guardians
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>
                    Clear
                  </Button>
                </div>
              )}
              <table className="w-full min-w-[48rem] border-collapse text-left font-sans">
                <caption className="sr-only">Students</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {canMessage && (
                      <th scope="col" className={`${th} w-10`}>
                        <input
                          type="checkbox"
                          aria-label="Choose every student on this page"
                          className="size-5 cursor-pointer accent-success"
                          checked={allPicked}
                          onChange={(event) =>
                            setPicked(
                              event.target.checked ? new Set(rows.map((row) => row.id)) : new Set(),
                            )
                          }
                        />
                      </th>
                    )}
                    <th scope="col" className={th}>
                      Student
                    </th>
                    <th scope="col" className={th}>
                      Class
                    </th>
                    <th scope="col" className={th}>
                      Guardian
                    </th>
                    {columns.attendance && (
                      <th scope="col" className={`${th} text-right`}>
                        Attendance
                      </th>
                    )}
                    {columns.fees && (
                      <th scope="col" className={`${th} text-right`}>
                        Fees owing
                      </th>
                    )}
                    <th scope="col" className={th}>
                      Status
                    </th>
                    <th scope="col" className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((student) => (
                    <tr key={student.id} className="border-b border-line last:border-0">
                      {canMessage && (
                        <td className={td}>
                          <input
                            type="checkbox"
                            aria-label={`Choose ${student.full_name}`}
                            className="size-5 cursor-pointer accent-success"
                            checked={picked.has(student.id)}
                            onChange={(event) => pick(student.id, event.target.checked)}
                          />
                        </td>
                      )}
                      <td className={td}>
                        <Link
                          href={`/students/${student.id}`}
                          className="group flex items-center gap-3"
                        >
                          <PhotoAvatar
                            name={student.full_name}
                            colorKey={student.id}
                            src={student.photo}
                          />
                          <span className="min-w-0">
                            <span className="block font-semibold group-hover:underline">
                              {student.full_name}
                            </span>
                            <span className="block text-caption text-muted">
                              {student.admission_number}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className={`${td} text-ink-soft`}>{student.school_class?.name ?? "—"}</td>
                      <td className={`${td} text-ink-soft`}>
                        {student.guardian ? (
                          <>
                            <span className="block">{student.guardian.name}</span>
                            <span className="block text-caption text-muted">
                              {student.guardian.phone}
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      {columns.attendance && (
                        <td className={`${td} text-right tabular-nums`}>
                          {attendanceText(student.attendance_rate)}
                        </td>
                      )}
                      {columns.fees && (
                        <td className={`${td} text-right tabular-nums`}>
                          {student.fees_balance == null ? (
                            "—"
                          ) : toAmount(student.fees_balance) > 0 ? (
                            <span className="font-semibold text-danger-ink">
                              {cedis(student.fees_balance)}
                            </span>
                          ) : (
                            <span className="text-muted">Paid up</span>
                          )}
                        </td>
                      )}
                      <td className={td}>
                        <Badge tone={STATUS_TONE[student.status] ?? "neutral"}>
                          {student.status_label || student.status}
                        </Badge>
                      </td>
                      <td className={`${td} text-right`}>
                        <RowMenu
                          student={student}
                          canEdit={canEdit}
                          onLeave={() => {
                            setMessage(null);
                            setLeaving(leaving(student));
                          }}
                          onRestore={() => {
                            setMessage(null);
                            setRestoring(leaving(student));
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {students.data && students.data.count > 0 && (
            <Pagination
              page={students.data.page}
              pageSize={students.data.page_size}
              count={students.data.count}
              totalPages={students.data.total_pages}
              noun="students"
              onPageChange={(page) => change({ page })}
            />
          )}
        </section>
      </div>

      <LeaveDialog
        student={leavingStudent}
        onOpenChange={(open) => {
          if (!open) setLeaving(null);
        }}
        onDone={setMessage}
      />
      <RestoreDialog
        student={restoring}
        onOpenChange={(open) => {
          if (!open) setRestoring(null);
        }}
        onDone={setMessage}
      />
    </>
  );
}

/** Students (05/01). */
export function StudentsPage() {
  return (
    <RequiresAccess module="students">
      <StudentsList />
    </RequiresAccess>
  );
}
