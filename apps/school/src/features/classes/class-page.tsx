"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Check, Download, Ellipsis, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { useStudents } from "@/features/students/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useClassFigures } from "@/features/attendance/api";
import { percent } from "@/features/attendance/attendance";
import { HistoryTable } from "@/features/attendance/history-table";
import { ClassResults } from "@/features/report-cards/class-results";
import { useClassWeek } from "@/features/timetable/api";
import { WeekGrid } from "@/features/timetable/week-grid";

import { useClass, useClassAssignments, useLevels, type Assignment, type SchoolClass } from "./api";
import { ClassDialog, DeleteDialog, type ClassTarget, type DeleteTarget } from "./class-dialogs";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

type Tab = "students" | "subjects" | "timetable" | "attendance" | "results";

function TeacherCell({ row }: { row: Assignment }) {
  if (!row.teacher) return <Badge tone="danger">No teacher</Badge>;
  if (row.teacher.status === "on_leave") {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span className="text-ink-soft">{row.teacher.full_name}</span>
        <Badge tone="warning">On leave</Badge>
      </span>
    );
  }
  return <span className="text-ink-soft">{row.teacher.full_name}</span>;
}

function SubjectsPanel({ rows }: { rows: Assignment[] }) {
  return (
    <section aria-labelledby="subjects-panel" className={cn(card, "self-start")}>
      <h2 id="subjects-panel" className="font-display text-title text-ink">
        Subjects
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 font-sans text-body-sm text-muted">No subjects for this class yet.</p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 font-sans text-body-sm"
            >
              <span className="font-bold text-ink">{row.subject.name}</span>
              <TeacherCell row={row} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StudentsTab({
  schoolClass,
  assignments,
}: {
  schoolClass: SchoolClass;
  assignments: Assignment[] | null;
}) {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const searched = params.get("q") ?? "";
  const students = useStudents({
    class: schoolClass.id,
    status: "active",
    q: searched.trim() || undefined,
    page: page > 1 ? page : undefined,
  });
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const go = useCallback(
    (next: { q?: string; page?: number }) => {
      const query = new URLSearchParams(params.toString());
      if (next.q !== undefined) {
        if (next.q.trim()) query.set("q", next.q.trim());
        else query.delete("q");
        query.delete("page");
      }
      if (next.page !== undefined) {
        if (next.page > 1) query.set("page", String(next.page));
        else query.delete("page");
      }
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback((q: string) => go({ q }), [go]);
  const [q, setQ] = useSearchBox(searched, applySearch);

  async function exportList() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile(
        "v1/students/export/",
        { class: schoolClass.id, status: "active" },
        "class-list.csv",
      );
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  const rows = students.data?.results ?? [];
  const offset = ((students.data?.page ?? 1) - 1) * (students.data?.page_size ?? 0);

  return (
    <div className={cn("grid gap-6", assignments && "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
      <section aria-label="Class list" className={cn(card, "flex min-w-0 flex-col gap-5")}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <label htmlFor="class-list-search" className="sr-only">
              Search the class list
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            />
            <Input
              id="class-list-search"
              type="search"
              className="ps-11"
              placeholder="Search class list"
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          {can("students", "export") && (
            <Button
              variant="outline"
              loading={exporting}
              loadingText="Preparing…"
              onClick={() => void exportList()}
            >
              <Download aria-hidden="true" /> Export class list
            </Button>
          )}
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        {students.isPending ? (
          <div role="status" aria-label="Loading students" className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : students.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the class list">
            {students.error.message}
          </Alert>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {searched ? "Nobody in this class matches." : "No students in this class yet."}
          </p>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
              <caption className="sr-only">{`Students in ${schoolClass.name}`}</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  {["#", "Student", "Gender", "Guardian"].map((name) => (
                    <th key={name} scope="col" className={th}>
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    <td className={`${td} text-muted`}>{offset + index + 1}</td>
                    <td className={td}>
                      <Link href={`/students/${row.id}`} className="group flex items-center gap-3">
                        <Avatar name={row.full_name} colorKey={row.id} />
                        <span className="min-w-0">
                          <span className="block font-semibold group-hover:underline">
                            {row.full_name}
                          </span>
                          <span className="block text-caption text-muted">
                            {row.admission_number}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className={`${td} text-ink-soft`}>
                      {row.gender === "female" ? "F" : row.gender === "male" ? "M" : "—"}
                    </td>
                    <td className={`${td} text-ink-soft`}>{row.guardian?.phone || "—"}</td>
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
            onPageChange={(next) => go({ page: next })}
          />
        )}
      </section>
      {assignments && <SubjectsPanel rows={assignments} />}
    </div>
  );
}

function SubjectsTab({ rows }: { rows: Assignment[] }) {
  const { can } = useSession();
  return (
    <section aria-label="Subjects and teachers" className={cn(card, "flex flex-col gap-4")}>
      {rows.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">
          No subjects for this class yet. Subjects are added to the grade levels they’re taught at.
        </p>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left font-sans">
            <caption className="sr-only">Subjects and their teachers</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                {["Subject", "Code", "Teacher", "Periods a week"].map((name) => (
                  <th key={name} scope="col" className={th}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line last:border-0">
                  <th scope="row" className={`${td} font-semibold`}>
                    {row.subject.name}
                  </th>
                  <td className={`${td} text-ink-soft`}>{row.subject.code || "—"}</td>
                  <td className={td}>
                    <TeacherCell row={row} />
                  </td>
                  <td className={td}>{row.periods_per_week}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {can("subjects", "edit") && (
        <p className="font-sans text-caption text-muted">
          Teachers are assigned on the{" "}
          <Link href="/subjects" className="font-bold text-success underline">
            Subjects
          </Link>{" "}
          page.
        </p>
      )}
    </section>
  );
}

function TimetableTab({ classId }: { classId: string }) {
  const { can } = useSession();
  const week = useClassWeek(classId, "published");
  if (week.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (week.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the timetable">
        {week.error.message}
      </Alert>
    );
  }
  return (
    <section aria-label="Timetable" className={cn(card, "flex flex-col gap-4")}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-sans text-body-sm text-muted sm:me-auto">
          {week.data.timetable
            ? `${week.data.term.name} · published timetable`
            : `No timetable is published for ${week.data.term.name} yet.`}
        </p>
        {can("timetable", "edit") && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/timetable?class=${classId}`}>Open in the timetable builder</Link>
          </Button>
        )}
      </div>
      {week.data.lessons.length > 0 && (
        <WeekGrid
          days={week.data.days}
          periods={week.data.periods}
          kinds={week.data.kinds}
          lessons={week.data.lessons}
          show="teacher"
        />
      )}
    </section>
  );
}

function ClassDetail({ id }: { id: string }) {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const schoolClass = useClass(id);
  const levels = useLevels();
  const showSubjects = can("subjects");
  const assignments = useClassAssignments(id, showSubjects);
  const girls = useStudents({ class: id, status: "active", gender: "female", page_size: 1 });
  const boys = useStudents({ class: id, status: "active", gender: "male", page_size: 1 });
  const [editing, setEditing] = useState<ClassTarget | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const showTimetable = can("timetable");
  const access = schoolClass.data?.access;
  const showAttendance = can("attendance") && (access?.attendance ?? false);
  const showResults = can("report_cards") && (access?.results ?? false);
  const figures = useClassFigures(id, showAttendance);
  const wanted = params.get("tab");
  const tab: Tab =
    wanted === "subjects" && showSubjects
      ? "subjects"
      : wanted === "timetable" && showTimetable
        ? "timetable"
        : wanted === "attendance" && showAttendance
          ? "attendance"
          : wanted === "results" && showResults
            ? "results"
            : "students";

  if (schoolClass.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (schoolClass.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load this class">
        <span className="flex flex-col items-start gap-2">
          {schoolClass.error.message}
          <Link href="/classes" className="font-bold underline">
            Back to classes
          </Link>
        </span>
      </Alert>
    );
  }
  const data = schoolClass.data;
  const rows = assignments.data?.results ?? null;
  const placesFree = (
    <StatCard
      label="Places free"
      value={count(Math.max(0, data.capacity - data.enrolled))}
      detail={data.enrolled >= data.capacity ? "Full" : `Capacity ${count(data.capacity)}`}
      bar={data.enrolled >= data.capacity ? "red" : "gold"}
    />
  );
  const untaught = rows?.filter((row) => !row.teacher).length ?? 0;
  const tabs: { key: Tab; label: string }[] = [
    { key: "students", label: "Students" },
    ...(showSubjects ? [{ key: "subjects" as const, label: "Subjects & teachers" }] : []),
    ...(showTimetable ? [{ key: "timetable" as const, label: "Timetable" }] : []),
    ...(showAttendance ? [{ key: "attendance" as const, label: "Attendance" }] : []),
    ...(showResults ? [{ key: "results" as const, label: "Results" }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow={`Academics / Classes / ${data.name}`}
        title={data.name}
        description={[
          data.class_teacher
            ? `Class teacher: ${data.class_teacher.full_name}`
            : "No class teacher yet",
          data.access && !data.access.class_teacher && data.access.subjects_taught.length > 0
            ? `You teach ${data.access.subjects_taught.join(", ")}`
            : null,
          data.room || null,
          `${count(data.enrolled)} / ${count(data.capacity)} students`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            {can("attendance", "create") && showAttendance && (
              <Button asChild variant="outline">
                <Link href={`/attendance?class=${data.id}`}>
                  <Check aria-hidden="true" /> Take attendance
                </Link>
              </Button>
            )}
            {can("students", "create") && (
              <Button asChild>
                <Link href={`/students/new?class=${data.id}`}>
                  <Plus aria-hidden="true" /> Add student
                </Link>
              </Button>
            )}
            {(can("classes", "edit") || can("classes", "delete")) && (
              <DropdownMenu>
                <DropdownMenuTrigger className="hover-tint inline-flex size-12 items-center justify-center rounded-lg border border-field bg-surface-raised text-ink">
                  <Ellipsis aria-hidden="true" className="size-5" />
                  <span className="sr-only">{`More for ${data.name}`}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {can("classes", "edit") && (
                    <DropdownMenuItem
                      onSelect={() => {
                        setMessage(null);
                        setEditing({ kind: "edit", schoolClass: data });
                      }}
                    >
                      <Pencil aria-hidden="true" /> Edit class
                    </DropdownMenuItem>
                  )}
                  {can("classes", "delete") && (
                    <DropdownMenuItem
                      tone="danger"
                      onSelect={() => setDeleting({ kind: "class", schoolClass: data })}
                    >
                      <Trash2 aria-hidden="true" /> Delete class
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />
      <nav aria-label={`${data.name} sections`} className="tab-strip mb-6">
        <ul className="flex min-w-max gap-2">
          {tabs.map((item) => (
            <li key={item.key}>
              <Link
                href={item.key === "students" ? pathname : `${pathname}?tab=${item.key}`}
                scroll={false}
                aria-current={item.key === tab ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                  item.key === tab
                    ? "border-accent font-bold text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-6">
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Students"
            value={count(data.enrolled)}
            detail={
              girls.data && boys.data
                ? `${count(girls.data.count)} girls · ${count(boys.data.count)} boys`
                : undefined
            }
            bar="green"
          />
          {figures.data ? (
            <StatCard
              label="Attendance this term"
              value={percent(figures.data.rate)}
              detail={figures.data.term.name}
              bar="gold"
            />
          ) : (
            placesFree
          )}
          {rows && (
            <StatCard
              label="Subjects"
              value={count(rows.length)}
              detail={
                untaught === 0 ? "All have a teacher" : `${count(untaught)} without a teacher`
              }
              bar={untaught === 0 ? "green" : "red"}
            />
          )}
          {figures.data ? (
            placesFree
          ) : (
            <StatCard label="Room" value={data.room || "—"} detail={data.level.name} bar="ink" />
          )}
        </div>
        {tab === "results" ? (
          <ClassResults classId={data.id} />
        ) : tab === "attendance" ? (
          <section aria-label="Registers" className={cn(card, "flex flex-col gap-4")}>
            <HistoryTable classId={data.id} />
          </section>
        ) : tab === "timetable" ? (
          <TimetableTab classId={data.id} />
        ) : tab === "subjects" && rows ? (
          <SubjectsTab rows={rows} />
        ) : (
          <StudentsTab schoolClass={data} assignments={rows} />
        )}
      </div>
      <ClassDialog
        target={editing}
        levels={levels.data?.levels ?? []}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onDone={setMessage}
      />
      <DeleteDialog
        target={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onDone={() => router.push("/classes")}
      />
    </>
  );
}

/** One class (06/09): its students, subjects, timetable, registers and results. */
export function ClassPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="classes">
      <ClassDetail id={id} />
    </RequiresAccess>
  );
}
