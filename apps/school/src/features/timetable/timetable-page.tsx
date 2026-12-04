"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { FilterChips } from "@repo/ui/filter-chips";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { CalendarClock, GripVertical, Pencil, Printer, TriangleAlert, Wand2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { useTeacherOptions } from "@/features/subjects/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { openFile } from "@/lib/download";
import { count } from "@/lib/format";

import {
  useBuilder,
  useClassWeek,
  useOverview,
  useTeacherWeek,
  type BuilderAction,
  type ClassWeek,
  type Lesson,
} from "./api";
import {
  conflictsByLesson,
  dropAction,
  startDay,
  statusPill,
  versionLine,
  type Held,
} from "./timetable";
import { setDragData, WeekGrid } from "./week-grid";

const card = "rounded-2xl border border-line bg-surface-raised p-4 sm:p-6";

type Layout = "week" | "day";

function Control({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 max-w-full min-w-0 items-center gap-2 rounded-xl border border-field bg-surface-raised ps-3">
      <label htmlFor={id} className="shrink-0 font-sans text-body-sm text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

const bare = "min-h-11 w-full min-w-0 border-0 bg-transparent font-bold shadow-none";

function visibleDays(all: { day: number; name: string }[], layout: Layout, chosen: number) {
  return layout === "day" ? all.filter((day) => day.day === chosen) : all;
}

function ConfirmAction({
  action,
  onOpenChange,
  onConfirm,
  busy,
}: {
  action: "clear" | "discard" | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  return (
    <Dialog open={action !== null} onOpenChange={onOpenChange}>
      <DialogContent
        title={action === "clear" ? "Take every lesson off the draft?" : "Discard the draft?"}
        description={
          action === "clear"
            ? "The draft becomes an empty week. The published timetable isn’t changed."
            : "Your changes since the last publish are thrown away. The published timetable stays as it is."
        }
      >
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button variant="danger" loading={busy} loadingText="Working…" onClick={onConfirm}>
            {action === "clear" ? "Clear the draft" : "Discard the draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Builder({ week, layout, day }: { week: ClassWeek; layout: Layout; day: number }) {
  const builder = useBuilder(week.school_class.id);
  const [held, setHeld] = useState<Held | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"clear" | "discard" | null>(null);
  const isDraft = week.timetable?.status === "draft";
  const editing = week.can_edit && isDraft;
  const conflicts = conflictsByLesson(week.problems);
  const unscheduled = week.problems?.unscheduled ?? [];
  const days = visibleDays(week.days, layout, day);
  const left = unscheduled.reduce((sum, item) => sum + item.count, 0);

  function run(action: BuilderAction, done?: string) {
    setNotice(null);
    builder.mutate(action, {
      onSuccess: (result) => {
        setHeld(null);
        if (action.kind === "auto-fill" && result.auto_fill) {
          const { placed, left: remaining } = result.auto_fill;
          setNotice(
            `${placed === 1 ? "1 lesson" : `${count(placed)} lessons`} placed.${
              remaining > 0 ? ` ${count(remaining)} couldn’t fit without a clash.` : ""
            }`,
          );
        } else if (done) {
          setNotice(done);
        }
        setConfirm(null);
      },
    });
  }

  function drop(next: Held, targetDay: number, period: string, occupant: Lesson | undefined) {
    const action = dropAction(next, targetDay, period, occupant);
    if (action) run(action);
  }

  const publishBlocked = (week.problems?.conflicts ?? []).some(
    (item) => item.kind === "teacher_busy",
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label={`${week.school_class.name} week`} className={card}>
        {builder.isError && (
          <Alert tone="danger" role="alert" className="mb-4">
            {builder.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div role="status" className={notice ? "mb-4" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {week.periods.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">The school day has no periods yet.</p>
        ) : (
          <WeekGrid
            days={days}
            periods={week.periods}
            kinds={week.kinds}
            lessons={week.lessons}
            conflicts={conflicts}
            show="teacher"
            editing={editing && !builder.isPending}
            held={held}
            onPick={(lesson) =>
              setHeld((current) =>
                current?.kind === "lesson" && current.lesson === lesson.id
                  ? null
                  : { kind: "lesson", lesson: lesson.id, label: lesson.subject.name },
              )
            }
            onSlot={(targetDay, period, occupant) =>
              held && drop(held, targetDay, period, occupant)
            }
            onDrop={drop}
          />
        )}
      </section>

      <aside
        aria-labelledby="lessons-heading"
        className={cn(card, "flex flex-col gap-5 self-start print:hidden")}
      >
        <h2 id="lessons-heading" className="font-display text-title text-ink">
          Lessons
        </h2>
        {(week.problems?.conflicts.length ?? 0) > 0 && (
          <Alert tone="danger">
            <span className="flex flex-col gap-1">
              <span className="font-bold">
                {week.problems?.conflicts.length === 1
                  ? "1 conflict"
                  : `${count(week.problems?.conflicts.length ?? 0)} conflicts`}
              </span>
              {(week.problems?.conflicts ?? []).slice(0, 4).map((item) => (
                <span key={`${item.lesson}:${item.kind}`}>{item.message}</span>
              ))}
            </span>
          </Alert>
        )}

        {!isDraft ? (
          <div className="flex flex-col gap-3">
            <p className="font-sans text-body-sm text-ink-soft">
              {week.timetable
                ? "This is the published timetable. Changes are made on a draft, which replaces it when you publish."
                : `${week.school_class.name} has no timetable for ${week.term.name} yet.`}
            </p>
            <Button
              loading={builder.isPending}
              loadingText="Opening…"
              onClick={() => run({ kind: "edit" })}
            >
              <Pencil aria-hidden="true" />{" "}
              {week.timetable ? "Edit timetable" : "Start the timetable"}
            </Button>
          </div>
        ) : (
          <>
            {held && (
              <div
                className="flex flex-col gap-2 rounded-xl bg-info-soft p-3 font-sans text-body-sm text-info-ink"
                role="status"
              >
                <span>{`Moving ${held.label}: choose a slot${held.kind === "lesson" ? ", or drop it on another lesson to swap" : ""}.`}</span>
                <span className="flex flex-wrap gap-2">
                  {held.kind === "lesson" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        run(
                          { kind: "remove", lesson: held.lesson },
                          `${held.label} is off the timetable.`,
                        )
                      }
                    >
                      Take it off
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setHeld(null)}>
                    Cancel
                  </Button>
                </span>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <h3 className="font-sans text-micro font-bold tracking-[0.08em] text-muted uppercase">
                {left > 0 ? `Unscheduled lessons · ${count(left)}` : "Unscheduled lessons"}
              </h3>
              {unscheduled.length === 0 ? (
                <p className="font-sans text-body-sm text-muted">
                  Every lesson is on the timetable.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {unscheduled.map((item) => {
                    const chosen = held?.kind === "new" && held.assignment === item.assignment;
                    return (
                      <li key={item.assignment}>
                        <button
                          type="button"
                          draggable
                          onDragStart={(event) =>
                            setDragData(event, {
                              kind: "new",
                              assignment: item.assignment,
                              label: item.subject,
                            })
                          }
                          onClick={() =>
                            setHeld(
                              chosen
                                ? null
                                : { kind: "new", assignment: item.assignment, label: item.subject },
                            )
                          }
                          aria-pressed={chosen}
                          className={cn(
                            "inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-surface-sunken px-3 font-sans text-body-sm font-bold text-ink",
                            chosen && "ring-2 ring-ink",
                          )}
                        >
                          <GripVertical aria-hidden="true" className="size-4 text-muted" />
                          {`${item.subject} · ${item.count}`}
                          <span className="sr-only">
                            {item.teacher ? ` with ${item.teacher}` : " (no teacher)"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="font-sans text-caption text-muted">
                Drag a lesson onto the grid, or pick it and then a slot. Teacher and room clashes
                are refused.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                disabled={left === 0}
                loading={builder.isPending && builder.variables?.kind === "auto-fill"}
                loadingText="Filling…"
                onClick={() => run({ kind: "auto-fill" })}
              >
                <Wand2 aria-hidden="true" /> Auto-fill timetable
              </Button>
              <Button
                disabled={publishBlocked}
                loading={builder.isPending && builder.variables?.kind === "publish"}
                loadingText="Publishing…"
                onClick={() =>
                  run(
                    { kind: "publish" },
                    "Published. Teachers, parents and students now see this version.",
                  )
                }
              >
                Publish timetable
              </Button>
              {publishBlocked && (
                <p className="font-sans text-caption text-danger">
                  A teacher is booked twice. Move one of the lessons to publish.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  onClick={() => setConfirm("discard")}
                >
                  Discard draft
                </Button>
                {week.lessons.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => setConfirm("clear")}
                  >
                    Clear all lessons
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
        <Link
          href="/timetable/school-day"
          className="inline-flex items-center gap-2 font-sans text-body-sm font-bold text-success underline"
        >
          <CalendarClock aria-hidden="true" className="size-4" /> Change the school day
        </Link>
      </aside>
      <ConfirmAction
        action={confirm}
        busy={builder.isPending}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        onConfirm={() =>
          confirm &&
          run(
            { kind: confirm },
            confirm === "clear" ? "The draft is empty." : "The draft is discarded.",
          )
        }
      />
    </div>
  );
}

function ClassView({
  classId,
  editor,
  layout,
  day,
}: {
  classId: string;
  editor: boolean;
  layout: Layout;
  day: number;
}) {
  const week = useClassWeek(classId, editor ? "current" : "published");
  if (week.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (week.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the timetable">
        {week.error.message}
      </Alert>
    );
  }
  if (week.data.can_edit) return <Builder week={week.data} layout={layout} day={day} />;
  const days = visibleDays(week.data.days, layout, day);
  return (
    <section aria-label={`${week.data.school_class.name} week`} className={card}>
      {week.data.lessons.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">{`No timetable is published for ${week.data.term.name} yet.`}</p>
      ) : (
        <WeekGrid
          days={days}
          periods={week.data.periods}
          kinds={week.data.kinds}
          lessons={week.data.lessons}
          show="teacher"
        />
      )}
    </section>
  );
}

function TeacherView({ staffId, layout, day }: { staffId: string; layout: Layout; day: number }) {
  const week = useTeacherWeek(staffId, false);
  if (!staffId) return <p className="font-sans text-body-sm text-muted">Choose a teacher.</p>;
  if (week.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (week.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the timetable">
        {week.error.message}
      </Alert>
    );
  }
  const days = visibleDays(week.data.days, layout, day);
  return (
    <section aria-label={`${week.data.teacher.full_name}’s week`} className={card}>
      <p className="mb-3 font-sans text-body-sm text-muted">
        {`${week.data.periods_per_week === 1 ? "1 lesson" : `${count(week.data.periods_per_week)} lessons`} a week · published timetables`}
      </p>
      <WeekGrid
        days={days}
        periods={week.data.periods}
        kinds={week.data.kinds}
        lessons={week.data.lessons}
        show="class"
      />
    </section>
  );
}

const PDF = "application/pdf, application/json";

/** Print: the browser's print of the screen, or the API's PDF of the published week, or
 * every class's or teacher's week (one a page) for whole-school staff. */
function PrintMenu({
  classId,
  teacherId,
  whole,
}: {
  classId: string;
  teacherId: string;
  whole: boolean;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const open = (query: Record<string, string>) => {
    setProblem(null);
    void openFile("v1/timetable/pdf/", query, PDF).catch((failure: unknown) =>
      setProblem(failure instanceof Error ? failure.message : "The PDF couldn’t be made."),
    );
  };
  return (
    <div className="flex flex-col items-end gap-2 print:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <Printer aria-hidden="true" /> Print
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => window.print()}>This screen</DropdownMenuItem>
          {classId && (
            <DropdownMenuItem onSelect={() => open({ class: classId })}>
              This class (PDF)
            </DropdownMenuItem>
          )}
          {teacherId && (
            <DropdownMenuItem onSelect={() => open({ teacher: teacherId })}>
              This teacher (PDF)
            </DropdownMenuItem>
          )}
          {whole && (
            <>
              <DropdownMenuItem onSelect={() => open({ all: "classes" })}>
                Every class (PDF)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => open({ all: "teachers" })}>
                Every teacher (PDF)
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
    </div>
  );
}

/** A teacher's published week: the staff profile's Timetable tab. */
export function StaffWeek({ staffId }: { staffId: string }) {
  return <TeacherView staffId={staffId} layout="week" day={0} />;
}

function Timetable() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const overview = useOverview();
  const canTeachers = can("subjects") && account.role.kind === "staff";
  const teachers = useTeacherOptions(canTeachers);
  const editor = can("timetable", "edit");

  const view = params.get("view") === "teacher" && canTeachers ? "teacher" : "class";
  const layout: Layout = params.get("layout") === "day" ? "day" : "week";
  const classes = overview.data?.results ?? [];
  const chosenClass = classes.find((item) => item.id === params.get("class")) ?? classes[0];
  const mine = teachers.data?.filter((teacher) => teacher.full_name === account.full_name) ?? [];
  const teacherId = params.get("teacher") ?? (mine.length === 1 ? (mine[0]?.id ?? "") : "");
  const [dayFallback] = useState(() => startDay([0, 1, 2, 3, 4].map((value) => ({ day: value }))));
  const day = Number(params.get("day") ?? dayFallback);

  function change(next: Record<string, string | null>) {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === "") query.delete(key);
      else query.set(key, value);
    }
    const text = query.toString();
    router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
  }

  const description =
    view === "class" && chosenClass
      ? [
          chosenClass.name,
          overview.data?.term.name,
          chosenClass.draft_version
            ? `Version ${chosenClass.draft_version} (draft)`
            : chosenClass.published_version
              ? `Version ${chosenClass.published_version}`
              : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : overview.data?.term.name;

  return (
    <>
      <PageHeader
        eyebrow="Academics / Timetable"
        title="Timetable"
        description={description}
        actions={
          <PrintMenu
            classId={view === "class" ? (chosenClass?.id ?? "") : ""}
            teacherId={view === "teacher" ? teacherId : ""}
            whole={account.role.data_scope === "all"}
          />
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        {canTeachers && (
          <Control id="timetable-view" label="View">
            <NativeSelect
              id="timetable-view"
              className={bare}
              wrapperClassName="min-w-0"
              value={view}
              onChange={(event) =>
                change({ view: event.target.value === "teacher" ? "teacher" : null })
              }
            >
              <option value="class">Class</option>
              <option value="teacher">Teacher</option>
            </NativeSelect>
          </Control>
        )}
        {view === "class" && classes.length > 0 && (
          <Control id="timetable-class" label="Class">
            <NativeSelect
              id="timetable-class"
              className={bare}
              wrapperClassName="min-w-0"
              value={chosenClass?.id ?? ""}
              onChange={(event) => change({ class: event.target.value })}
            >
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {editor && item.draft_version ? " · draft" : ""}
                  {editor && !item.draft_version && !item.published_version ? " · not started" : ""}
                </option>
              ))}
            </NativeSelect>
          </Control>
        )}
        {view === "teacher" && teachers.data && (
          <Control id="timetable-teacher" label="Teacher">
            <NativeSelect
              id="timetable-teacher"
              className={bare}
              wrapperClassName="min-w-0"
              value={teacherId}
              onChange={(event) => change({ teacher: event.target.value })}
            >
              <option value="">Choose</option>
              {teachers.data.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.full_name}
                </option>
              ))}
            </NativeSelect>
          </Control>
        )}
        <FilterChips
          label="Show"
          chips={[
            { value: "week", label: "Week" },
            { value: "day", label: "Day" },
          ]}
          value={layout}
          onChange={(value) => change({ layout: value === "day" ? "day" : null })}
        />
        {layout === "day" && (
          <Control id="timetable-day" label="Day">
            <NativeSelect
              id="timetable-day"
              className={bare}
              wrapperClassName="min-w-0"
              value={day}
              onChange={(event) => change({ day: event.target.value })}
            >
              {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                (name, index) => (
                  <option key={name} value={index}>
                    {name}
                  </option>
                ),
              )}
            </NativeSelect>
          </Control>
        )}
        {view === "class" && editor && chosenClass && <ClassStatus classId={chosenClass.id} />}
      </div>

      {overview.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : overview.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the timetable">
          {overview.error.message}
        </Alert>
      ) : view === "teacher" ? (
        <TeacherView staffId={teacherId} layout={layout} day={day} />
      ) : !chosenClass ? (
        <Alert tone="info" title="No classes to show">
          {account.role.kind === "staff"
            ? "Add classes under Classes first."
            : "Your children’s classes will show here."}
        </Alert>
      ) : (
        <ClassView
          key={chosenClass.id}
          classId={chosenClass.id}
          editor={editor}
          layout={layout}
          day={day}
        />
      )}
    </>
  );
}

/** The pill beside the controls: "Draft · last saved 2 min ago". */
function ClassStatus({ classId }: { classId: string }) {
  const week = useClassWeek(classId, "current");
  if (!week.data) return null;
  const pill = statusPill(week.data);
  const problems = week.data.problems?.conflicts.length ?? 0;
  return (
    <span className="flex flex-wrap items-center gap-2 sm:ms-auto">
      {problems > 0 && (
        <Badge tone="danger">
          <TriangleAlert aria-hidden="true" className="size-3.5" />{" "}
          {problems === 1 ? "1 conflict" : `${count(problems)} conflicts`}
        </Badge>
      )}
      <Badge tone={pill.tone}>{pill.text}</Badge>
      <span className="sr-only">{versionLine(week.data)}</span>
    </span>
  );
}

/** Timetable builder and views (06/04). */
export function TimetablePage() {
  return (
    <RequiresAccess module="timetable">
      <Timetable />
    </RequiresAccess>
  );
}
