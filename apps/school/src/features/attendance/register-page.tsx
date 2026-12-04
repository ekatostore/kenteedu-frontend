"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { CalendarDays, Check, CheckCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { PendingNotice } from "@/features/offline/offline-notices";
import { registerKey } from "@/features/offline/outbox";
import { usePending } from "@/features/offline/use-outbox";
import { AttendanceCard } from "@/features/students/student-profile";
import { useStudents } from "@/features/students/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { count, longDate, stamp } from "@/lib/format";

import {
  useAttendanceClasses,
  useSaveRegister,
  useSheet,
  type AttendanceClasses,
  type Sheet,
} from "./api";
import {
  allPresent,
  classOption,
  countMarks,
  hasChanges,
  marksBody,
  marksFrom,
  registerFiltersFrom,
  registerSearch,
  registerState,
  savedMessage,
  standInText,
  STATUS_KEYS,
  STATUS_STYLE,
  todayIso,
  type Mark,
  type RegisterFilters,
  type StatusKey,
} from "./attendance";
import { AttendanceFrame } from "./attendance-frame";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

function Control({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-2 rounded-xl border border-field bg-surface-raised ps-3">
      <label htmlFor={id} className="font-sans text-body-sm text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

const bare = "min-h-11 w-auto border-0 bg-transparent font-bold shadow-none";

function StatusPicker({
  name,
  studentId,
  value,
  disabled,
  statuses,
  onChange,
}: {
  name: string;
  studentId: string;
  value: StatusKey | null;
  disabled: boolean;
  statuses: Sheet["statuses"];
  onChange: (status: StatusKey) => void;
}) {
  return (
    <fieldset
      className="inline-flex overflow-hidden rounded-lg border border-field"
      disabled={disabled}
    >
      <legend className="sr-only">{`Mark for ${name}`}</legend>
      {STATUS_KEYS.map((key) => {
        const status = statuses.find((item) => item.key === key);
        const id = `mark-${studentId}-${key}`;
        const chosen = value === key;
        return (
          <span key={key} className="border-e border-field last:border-e-0">
            <input
              id={id}
              type="radio"
              name={`mark-${studentId}`}
              className="peer sr-only"
              checked={chosen}
              onChange={() => onChange(key)}
            />
            <label
              htmlFor={id}
              className={cn(
                "flex size-11 cursor-pointer items-center justify-center font-sans text-body-sm font-bold peer-focus-visible:outline-3 peer-focus-visible:-outline-offset-3 peer-focus-visible:outline-ink peer-disabled:cursor-not-allowed",
                chosen
                  ? STATUS_STYLE[key].on
                  : "bg-surface-raised text-ink-soft hover:bg-surface-sunken",
              )}
            >
              <span aria-hidden="true">{status?.letter ?? key[0]?.toUpperCase()}</span>
              <span className="sr-only">{status?.label ?? key}</span>
            </label>
          </span>
        );
      })}
    </fieldset>
  );
}

function RegisterSheet({
  sheet,
  classes,
  onDirtyChange,
}: {
  sheet: Sheet;
  classes: AttendanceClasses;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { can } = useSession();
  const save = useSaveRegister();
  const standIn = standInText(
    classes.results.find((item) => item.id === sheet.school_class.id)?.is_class_teacher ?? false,
    sheet.school_class.class_teacher,
    sheet.register?.taken_by,
  );
  const [marks, setMarks] = useState<Record<string, Mark>>(() => marksFrom(sheet.rows));
  const [sms, setSms] = useState(sheet.send_sms_default ?? classes.sms_absent_default);
  const [message, setMessage] = useState<string | null>(null);
  const state = registerState(sheet);
  const locked = state === "closed" || (state === "submitted" && !can("attendance", "edit"));
  const counts = countMarks(marks);
  const dirty = hasChanges(sheet.rows, marks);
  const pending = usePending(registerKey(sheet.school_class.id, sheet.date, sheet.session));

  function replace(updated: Record<string, Mark>) {
    setMarks(updated);
    onDirtyChange(hasChanges(sheet.rows, updated));
    setMessage(null);
  }

  function update(id: string, next: Partial<Mark>) {
    replace({ ...marks, [id]: { ...(marks[id] ?? { status: null, note: "" }), ...next } });
  }

  function send(submit: boolean) {
    setMessage(null);
    save.mutate(
      {
        school_class: sheet.school_class.id,
        date: sheet.date,
        session: sheet.session,
        marks: marksBody(sheet.rows, marks),
        submit,
        send_sms: sms,
        label: [
          sheet.school_class.name,
          `${sheet.session_label || "Morning"} register`,
          longDate(sheet.date),
        ].join(" · "),
      },
      {
        onSuccess: (result) => {
          onDirtyChange(false);
          setMessage(
            result.queued
              ? `${submit ? "Register" : "Draft"} saved on this phone. It will be sent when you’re back online.`
              : savedMessage(submit, result.sms_queued, state === "submitted"),
          );
        },
      },
    );
  }

  const tiles: { key: StatusKey; label: string }[] = [
    { key: "present", label: "Present" },
    { key: "absent", label: "Absent" },
    { key: "late", label: "Late" },
    { key: "excused", label: "Excused" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="Register" className={cn(card, "flex min-w-0 flex-col gap-4")}>
        {sheet.problem && (
          <Alert tone="info" title="No register for this day">
            {sheet.problem}
          </Alert>
        )}
        {standIn && <Alert tone="warning">{standIn}</Alert>}
        {pending && <PendingNotice status={pending.status} problem={pending.problem} />}
        {state === "submitted" && sheet.register && (
          <Alert tone={locked ? "info" : "success"}>
            {`Submitted${sheet.register.taken_by ? ` by ${sheet.register.taken_by}` : ""}${
              sheet.register.stand_in ? " (standing in)" : ""
            }${
              sheet.register.submitted_at ? ` · ${stamp(sheet.register.submitted_at)}` : ""
            }.${locked ? " Ask an admin to change it." : " Changes are saved when you submit again."}`}
          </Alert>
        )}
        {sheet.rows.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            No students in this class on this day.
          </p>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
              <caption className="sr-only">{`${sheet.school_class.name} register`}</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  {["#", "Student", "Status", "Note"].map((name) => (
                    <th key={name} scope="col" className={th}>
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row, index) => {
                  const mark = marks[row.student.id] ?? { status: null, note: "" };
                  return (
                    <tr key={row.student.id} className="border-b border-line last:border-0">
                      <td className={`${td} text-muted`}>{index + 1}</td>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <Avatar name={row.student.full_name} colorKey={row.student.id} />
                          <span className="min-w-0">
                            <span className="block font-semibold">{row.student.full_name}</span>
                            <span className="block text-caption text-muted">
                              {row.student.admission_number}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className={td}>
                        <StatusPicker
                          name={row.student.full_name}
                          studentId={row.student.id}
                          value={mark.status}
                          disabled={locked}
                          statuses={sheet.statuses}
                          onChange={(status) => update(row.student.id, { status })}
                        />
                      </td>
                      <td className={td}>
                        <label htmlFor={`note-${row.student.id}`} className="sr-only">
                          {`Note for ${row.student.full_name}`}
                        </label>
                        <Input
                          id={`note-${row.student.id}`}
                          maxLength={200}
                          placeholder="Add a note"
                          disabled={locked}
                          value={mark.note}
                          onChange={(event) => update(row.student.id, { note: event.target.value })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside
        aria-labelledby="register-summary"
        className={cn(card, "flex flex-col gap-5 self-start")}
      >
        <div>
          <h2 id="register-summary" className="font-display text-title text-ink">
            Summary
          </h2>
          <p className="font-sans text-body-sm text-muted">
            {`${count(sheet.rows.length)} ${sheet.rows.length === 1 ? "student" : "students"}`}
            {counts.unmarked > 0 && ` · ${count(counts.unmarked)} not marked`}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          {tiles.map((tile) => (
            <div
              key={tile.key}
              className={cn("rounded-xl px-4 py-3 font-sans", STATUS_STYLE[tile.key].tile)}
            >
              <dd className="font-display text-display-md">{count(counts[tile.key])}</dd>
              <dt className="text-body-sm font-bold">{tile.label}</dt>
            </div>
          ))}
        </dl>
        {!locked && (
          <>
            {counts.unmarked > 0 && (
              <Button variant="outline" onClick={() => replace(allPresent(marks))}>
                <CheckCheck aria-hidden="true" /> Mark the rest present
              </Button>
            )}
            <Checkbox
              checked={sms}
              onChange={(event) => setSms(event.target.checked)}
              label="Send SMS to guardians of absent students"
              description="Once per student per register, even if you change it later."
            />
            {save.isError && (
              <Alert tone="danger" role="alert">
                {save.error.message || FALLBACK_ERROR}
              </Alert>
            )}
            <div role="status" className={message ? "" : "sr-only"}>
              {message && <Alert tone="success">{message}</Alert>}
            </div>
            <Button
              disabled={counts.unmarked > 0 || sheet.rows.length === 0}
              loading={save.isPending && save.variables?.submit === true}
              loadingText="Submitting…"
              onClick={() => send(true)}
            >
              <Check aria-hidden="true" />{" "}
              {state === "submitted" ? "Save changes" : "Submit register"}
            </Button>
            {counts.unmarked > 0 && (
              <p className="font-sans text-caption text-muted">Mark every student to submit.</p>
            )}
            {state !== "submitted" && (
              <Button
                variant="ghost"
                className="self-start text-success"
                disabled={!dirty && state === "draft"}
                loading={save.isPending && save.variables?.submit === false}
                loadingText="Saving…"
                onClick={() => send(false)}
              >
                Save draft
              </Button>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

function StaffRegister() {
  const confirm = useConfirm();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [today] = useState(todayIso);
  const filters = registerFiltersFrom(params, today);
  const classes = useAttendanceClasses();
  const list = classes.data?.results ?? [];
  const chosen =
    list.find((item) => item.id === filters.class) ??
    list.find((item) => item.is_class_teacher) ??
    list[0];
  const sessions = classes.data?.sessions ?? [];
  const session = sessions.some((item) => item.key === filters.session)
    ? filters.session
    : (sessions[0]?.key ?? "morning");
  const sheet = useSheet(chosen?.id ?? "", filters.date, session);
  const [dirty, setDirty] = useState(false);

  async function change(next: Partial<RegisterFilters>) {
    if (
      dirty &&
      !(await confirm({
        title: "Leave this register?",
        description: "Marks you haven’t saved will be lost.",
        confirmLabel: "Leave",
        cancelLabel: "Stay",
      }))
    )
      return;
    setDirty(false);
    router.replace(
      `${pathname}${registerSearch({ ...filters, class: chosen?.id ?? "", session, ...next }, today)}`,
      { scroll: false },
    );
  }

  const description = chosen
    ? [
        chosen.name,
        `${sessions.find((item) => item.key === session)?.label ?? "Morning"} register`,
        longDate(filters.date),
      ].join(" · ")
    : undefined;

  return (
    <AttendanceFrame
      tab="register"
      eyebrow="Academics / Attendance"
      title="Take attendance"
      description={description}
      classId={chosen?.id}
      actions={
        chosen ? (
          <Button asChild variant="outline">
            <Link href={`/attendance/history?class=${chosen.id}`}>
              <CalendarDays aria-hidden="true" /> History
            </Link>
          </Button>
        ) : undefined
      }
    >
      {classes.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : classes.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load your classes">
          {classes.error.message}
        </Alert>
      ) : !chosen ? (
        <Alert tone="info" title="No classes to take attendance for">
          Class teachers take their own class’s registers. You aren’t class teacher of a class this
          year; ask your School Admin if you should be.
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <Control id="register-class" label="Class">
              <NativeSelect
                id="register-class"
                className={bare}
                value={chosen.id}
                onChange={(event) => change({ class: event.target.value })}
              >
                {list.map((item) => (
                  <option key={item.id} value={item.id}>
                    {classOption(item)}
                  </option>
                ))}
              </NativeSelect>
            </Control>
            <Control id="register-date" label="Date">
              <input
                id="register-date"
                type="date"
                max={today}
                value={filters.date}
                onChange={(event) => event.target.value && change({ date: event.target.value })}
                className="min-h-11 rounded-lg bg-transparent px-2 font-sans text-body-sm font-bold text-ink"
              />
            </Control>
            {sessions.length > 1 && (
              <Control id="register-session" label="Session">
                <NativeSelect
                  id="register-session"
                  className={bare}
                  value={session}
                  onChange={(event) => change({ session: event.target.value })}
                >
                  {sessions.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </NativeSelect>
              </Control>
            )}
            {sheet.data?.register && (
              <Badge tone={sheet.data.register.status === "submitted" ? "success" : "warning"}>
                {sheet.data.register.status === "submitted" ? "Submitted" : "Draft"}
              </Badge>
            )}
          </div>
          {sheet.isPending ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : sheet.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t open this register">
              {sheet.error.message}
            </Alert>
          ) : (
            <RegisterSheet
              key={`${chosen.id}:${filters.date}:${session}:${sheet.dataUpdatedAt}`}
              sheet={sheet.data}
              classes={classes.data}
              onDirtyChange={setDirty}
            />
          )}
        </div>
      )}
    </AttendanceFrame>
  );
}

/** Parents and students: each child's attendance this term. */
function FamilyAttendance() {
  const students = useStudents({ status: "active" });
  return (
    <AttendanceFrame
      tab="reports"
      eyebrow="My school / Attendance"
      title="Attendance"
      description="This term"
    >
      {students.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : students.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the attendance">
          {students.error.message}
        </Alert>
      ) : students.data.results.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No students to show.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {students.data.results.map((student) => (
            <AttendanceCard
              key={student.id}
              id={student.id}
              full
              title={students.data.results.length > 1 ? student.full_name : "Attendance"}
            />
          ))}
        </div>
      )}
    </AttendanceFrame>
  );
}

/** Take attendance (06/05), or a family's attendance. */
export function RegisterPage() {
  const { account, can } = useSession();
  if (account.role.kind !== "staff") return <FamilyAttendance />;
  if (!can("attendance", "create")) {
    return (
      <AttendanceFrame tab="register" eyebrow="Academics / Attendance" title="Attendance">
        <Alert tone="info" title="Registers are taken by teachers">
          <Link href="/attendance/reports" className="font-bold underline">
            See the attendance reports
          </Link>
        </Alert>
      </AttendanceFrame>
    );
  }
  return <StaffRegister />;
}
