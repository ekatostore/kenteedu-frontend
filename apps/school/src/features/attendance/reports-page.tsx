"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Download, Phone, Printer, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { useLevels } from "@/features/classes/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { count, dayMonth } from "@/lib/format";

import {
  useAttendanceClasses,
  useAttendanceSettings,
  useReport,
  useSaveAttendanceSettings,
  type AttendanceSettings,
  type Report,
} from "./api";
import {
  lateCaption,
  percent,
  PERIODS,
  rateTone,
  reportFiltersFrom,
  reportQuery,
  reportSearch,
  SESSION_SETTINGS,
  type ReportFilters,
} from "./attendance";
import { AttendanceFrame } from "./attendance-frame";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

const BAR: Record<string, string> = {
  success: "bg-success",
  warning: "bg-accent",
  danger: "bg-danger",
  neutral: "bg-surface-sunken",
};
const BADGE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  success: "success",
  warning: "warning",
  danger: "danger",
  neutral: "neutral",
};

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

function WeeklyChart({ report }: { report: Report }) {
  return (
    <section aria-labelledby="weekly-heading" className={card}>
      <h2 id="weekly-heading" className="font-display text-title text-ink">
        Weekly attendance
      </h2>
      {report.weekly.length === 0 ? (
        <p className="mt-4 font-sans text-body-sm text-muted">
          No submitted registers in this period yet.
        </p>
      ) : (
        <>
          <ol
            className="mt-5 flex h-56 items-end gap-2 border-b border-line"
            aria-label="Attendance by week"
          >
            {report.weekly.map((week) => {
              const tone = rateTone(week.rate, report.target_rate, report.follow_up_below);
              return (
                <li key={week.week} className="flex h-full min-w-6 flex-1 flex-col justify-end">
                  <span className="sr-only">{`${week.label}: ${percent(week.rate)}`}</span>
                  <span
                    aria-hidden="true"
                    title={`${week.label}: ${percent(week.rate)}`}
                    className={cn("block rounded-t-lg", BAR[tone])}
                    style={{ height: `${Math.max(2, week.rate ?? 0)}%` }}
                  />
                </li>
              );
            })}
          </ol>
          <ol aria-hidden="true" className="mt-2 flex gap-2">
            {report.weekly.map((week) => (
              <li
                key={week.week}
                className="min-w-6 flex-1 text-center font-sans text-caption text-muted"
              >
                {week.label}
              </li>
            ))}
          </ol>
          <p className="mt-3 font-sans text-caption text-muted">
            {`Gold below the ${report.target_rate}% target, red below ${report.follow_up_below}%.`}
          </p>
        </>
      )}
    </section>
  );
}

function WeekdayBars({ report }: { report: Report }) {
  return (
    <section aria-labelledby="weekday-heading" className={card}>
      <h2 id="weekday-heading" className="font-display text-title text-ink">
        By day of the week
      </h2>
      {report.by_weekday.length === 0 ? (
        <p className="mt-4 font-sans text-body-sm text-muted">Nothing yet.</p>
      ) : (
        <dl className="mt-5 flex flex-col gap-4">
          {report.by_weekday.map((day) => {
            const tone = rateTone(day.rate, report.target_rate, report.follow_up_below);
            return (
              <div
                key={day.day}
                className="grid grid-cols-[6rem_minmax(0,1fr)_3.5rem] items-center gap-3 font-sans"
              >
                <dt className="text-body-sm font-bold text-ink">{day.name}</dt>
                <dd
                  className="h-2.5 overflow-hidden rounded-full bg-surface-sunken"
                  aria-hidden="true"
                >
                  <span
                    className={cn("block h-full rounded-full", BAR[tone])}
                    style={{ width: `${day.rate ?? 0}%` }}
                  />
                </dd>
                <dd className="text-right text-body-sm font-bold text-ink">{percent(day.rate)}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}

function SettingsForm({ settings, onDone }: { settings: AttendanceSettings; onDone: () => void }) {
  const save = useSaveAttendanceSettings();
  const [values, setValues] = useState({
    sessions: settings.sessions,
    target_rate: String(settings.target_rate),
    follow_up_below: String(settings.follow_up_below),
    sms_absent_default: settings.sms_absent_default,
    change_window_days: String(settings.change_window_days),
  });
  const number = (text: string, low: number, high: number) =>
    /^\d+$/.test(text.trim()) && Number(text) >= low && Number(text) <= high;
  const errors = {
    target_rate: number(values.target_rate, 50, 100) ? undefined : "50 to 100",
    follow_up_below: number(values.follow_up_below, 50, 100) ? undefined : "50 to 100",
    change_window_days: number(values.change_window_days, 0, 60) ? undefined : "0 to 60 days",
  };
  const valid = !errors.target_rate && !errors.follow_up_below && !errors.change_window_days;
  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        save.mutate(
          {
            sessions: values.sessions,
            target_rate: Number(values.target_rate),
            follow_up_below: Number(values.follow_up_below),
            sms_absent_default: values.sms_absent_default,
            change_window_days: Number(values.change_window_days),
          },
          { onSuccess: onDone },
        );
      }}
    >
      <DialogBody>
        {save.isError && (
          <Alert tone="danger" role="alert">
            {save.error instanceof ApiError ? save.error.message || FALLBACK_ERROR : FALLBACK_ERROR}
          </Alert>
        )}
        <Field id="settings-sessions" label="Registers each day">
          {(control) => (
            <NativeSelect
              {...control}
              value={values.sessions}
              onChange={(event) =>
                setValues((current) => ({ ...current, sessions: event.target.value }))
              }
            >
              {SESSION_SETTINGS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field id="settings-target" label="Target (%)" error={errors.target_rate}>
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.target_rate}
                onChange={(event) =>
                  setValues((current) => ({ ...current, target_rate: event.target.value }))
                }
              />
            )}
          </Field>
          <Field id="settings-follow" label="Follow up below (%)" error={errors.follow_up_below}>
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.follow_up_below}
                onChange={(event) =>
                  setValues((current) => ({ ...current, follow_up_below: event.target.value }))
                }
              />
            )}
          </Field>
          <Field
            id="settings-window"
            label="Changes allowed for (days)"
            error={errors.change_window_days}
          >
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={values.change_window_days}
                onChange={(event) =>
                  setValues((current) => ({ ...current, change_window_days: event.target.value }))
                }
              />
            )}
          </Field>
        </div>
        <Checkbox
          checked={values.sms_absent_default}
          onChange={(event) =>
            setValues((current) => ({ ...current, sms_absent_default: event.target.checked }))
          }
          label="Text guardians of absent students by default"
          description="Teachers can still untick it on each register."
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={!valid} loading={save.isPending} loadingText="Saving…">
          Save settings
        </Button>
      </DialogFooter>
    </form>
  );
}

function SettingsButton() {
  const { can } = useSession();
  const allowed = can("settings", "edit");
  const settings = useAttendanceSettings(allowed);
  const [open, setOpen] = useState(false);
  if (!allowed || !settings.data) return null;
  return (
    <>
      <Button variant="outline" className="print:hidden" onClick={() => setOpen(true)}>
        <Settings2 aria-hidden="true" /> Settings
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Attendance settings" description="These apply to every class.">
          {open && <SettingsForm settings={settings.data} onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Reports() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = reportFiltersFrom(params);
  const query = reportQuery(filters);
  const report = useReport(query);
  const classes = useAttendanceClasses();
  const levels = useLevels(can("classes"));
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function change(next: Partial<ReportFilters>) {
    router.replace(`${pathname}${reportSearch({ ...filters, ...next })}`, { scroll: false });
  }

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/attendance/reports/export/", query, "attendance.csv");
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setExporting(false);
    }
  }

  const data = report.data;
  const classList = classes.data?.results ?? [];
  const levelList = levels.data?.levels ?? [];
  const scope = filters.class
    ? (classList.find((item) => item.id === filters.class)?.name ?? "One class")
    : filters.level
      ? (levelList.find((item) => item.id === filters.level)?.name ?? "One level")
      : "whole school";

  return (
    <AttendanceFrame
      tab="reports"
      eyebrow="Academics / Attendance / Reports"
      title="Attendance reports"
      description={data ? `${data.term.name} · ${scope}` : undefined}
      actions={
        <>
          {can("attendance", "export") && (
            <Button
              variant="outline"
              className="print:hidden"
              loading={exporting}
              loadingText="Preparing…"
              onClick={() => void exportCsv()}
            >
              <Download aria-hidden="true" /> Export CSV
            </Button>
          )}
          <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Print
          </Button>
          <SettingsButton />
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          {levelList.length > 0 && (
            <Control id="report-level" label="Level">
              <NativeSelect
                id="report-level"
                className={bare}
                value={filters.level}
                onChange={(event) => change({ level: event.target.value, class: "" })}
              >
                <option value="">All</option>
                {levelList.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.name}
                  </option>
                ))}
              </NativeSelect>
            </Control>
          )}
          {classList.length > 0 && (
            <Control id="report-class" label="Class">
              <NativeSelect
                id="report-class"
                className={bare}
                value={filters.class}
                onChange={(event) => change({ class: event.target.value })}
              >
                <option value="">All classes</option>
                {classList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </Control>
          )}
          <Control id="report-period" label="Period">
            <NativeSelect
              id="report-period"
              className={bare}
              value={filters.period}
              onChange={(event) => change({ period: event.target.value })}
            >
              {PERIODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          </Control>
          {filters.period === "custom" && (
            <>
              <Control id="report-start" label="From">
                <input
                  id="report-start"
                  type="date"
                  className="min-h-11 bg-transparent px-2 font-sans text-body-sm font-bold text-ink"
                  value={filters.start}
                  onChange={(event) => change({ start: event.target.value })}
                />
              </Control>
              <Control id="report-end" label="To">
                <input
                  id="report-end"
                  type="date"
                  className="min-h-11 bg-transparent px-2 font-sans text-body-sm font-bold text-ink"
                  value={filters.end}
                  onChange={(event) => change({ end: event.target.value })}
                />
              </Control>
            </>
          )}
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        {data && (
          <p className="font-sans text-body-sm text-muted">{`${data.period.label} · ${dayMonth(data.period.start)} – ${dayMonth(data.period.end)}`}</p>
        )}

        {report.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : report.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the report">
            {report.error.message}
          </Alert>
        ) : data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Average attendance"
                value={percent(data.rate)}
                detail={`Target ${data.target_rate}%`}
                bar={data.rate !== null && data.rate >= data.target_rate ? "green" : "gold"}
              />
              <StatCard
                label="Days lost to absence"
                value={count(data.days_lost)}
                detail="All students"
                bar="red"
              />
              <StatCard
                label="Late arrivals"
                value={count(data.late)}
                detail={lateCaption(data)}
                bar="gold"
              />
              <StatCard
                label={`Below ${data.follow_up_below}%`}
                value={`${count(data.below_count)} ${data.below_count === 1 ? "student" : "students"}`}
                detail="Need follow-up"
                bar="ink"
              />
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <WeeklyChart report={data} />
              <WeekdayBars report={data} />
            </div>
            <section aria-labelledby="below-heading" className={cn(card, "flex flex-col gap-4")}>
              <h2 id="below-heading" className="font-display text-title text-ink">
                {`Students below ${data.follow_up_below}%`}
              </h2>
              {data.below.length === 0 ? (
                <p className="font-sans text-body-sm text-muted">
                  Nobody is below the follow-up line.
                </p>
              ) : (
                <div className="relative -mx-3 overflow-x-auto">
                  <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
                    <caption className="sr-only">Students who need follow-up</caption>
                    <thead>
                      <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                        {["Student", "Class", "Days absent", "Rate", "Guardian"].map((name) => (
                          <th key={name} scope="col" className={th}>
                            {name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.below.map((row) => (
                        <tr key={row.student.id} className="border-b border-line last:border-0">
                          <td className={td}>
                            <Link
                              href={`/students/${row.student.id}?tab=attendance`}
                              className="group flex items-center gap-3"
                            >
                              <Avatar name={row.student.full_name} colorKey={row.student.id} />
                              <span className="font-semibold group-hover:underline">
                                {row.student.full_name}
                              </span>
                            </Link>
                          </td>
                          <td className={`${td} text-ink-soft`}>{row.school_class || "—"}</td>
                          <td className={td}>{count(row.days_absent)}</td>
                          <td className={td}>
                            <Badge
                              tone={
                                BADGE[rateTone(row.rate, data.target_rate, data.follow_up_below)] ??
                                "neutral"
                              }
                            >
                              {percent(row.rate)}
                            </Badge>
                          </td>
                          <td className={td}>
                            {row.guardian?.phone ? (
                              <a
                                href={`tel:${row.guardian.phone.replace(/\s+/g, "")}`}
                                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-field px-3 font-bold text-ink hover:bg-surface-sunken"
                              >
                                <Phone aria-hidden="true" className="size-4" />
                                <span>
                                  {row.guardian.phone}
                                  <span className="sr-only">{`, call ${row.guardian.name}`}</span>
                                </span>
                              </a>
                            ) : (
                              <span className="text-muted">No guardian phone</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </AttendanceFrame>
  );
}

/** Attendance reports (06/13). */
export function ReportsPage() {
  return <Reports />;
}
