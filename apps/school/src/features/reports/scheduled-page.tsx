"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Field, FieldSet } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ArrowLeft, Ellipsis, Pencil, Plus, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { longDate } from "@/lib/format";

import {
  useCatalogue,
  useDeleteSchedule,
  useSaveSchedule,
  useSchedules,
  useSendNow,
  type Report,
  type Schedule,
} from "./api";
import { useReportOptions } from "./report-options";
import {
  describeSchedule,
  MAX_RECIPIENTS,
  scheduleBody,
  scheduleValuesFrom,
  validateSchedule,
  WEEKDAYS,
  type ScheduleErrors,
  type ScheduleValues,
} from "./reports";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function ScheduleForm({
  schedule,
  reports,
  onDone,
}: {
  schedule: Schedule | null;
  reports: Report[];
  onDone: (text: string) => void;
}) {
  const { account } = useSession();
  const options = useReportOptions();
  const save = useSaveSchedule();
  const [values, setValues] = useState<ScheduleValues>(() =>
    scheduleValuesFrom(schedule, account.email),
  );
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const set = (next: Partial<ScheduleValues>) => setValues((current) => ({ ...current, ...next }));
  const report = reports.find((item) => item.key === values.report);
  const emailable = reports.filter((item) => item.formats.includes("csv"));

  function submit() {
    const found = validateSchedule(values, report);
    setErrors(found);
    if (Object.keys(found).length > 0 || !report) return;
    save.mutate(
      { id: schedule?.id, body: scheduleBody(values, report) },
      {
        onSuccess: (saved) =>
          onDone(`${saved.title} is scheduled: ${describeSchedule(saved).toLowerCase()}.`),
        onError: (failure) => {
          if (!(failure instanceof ApiError)) return;
          const fields: ScheduleErrors = {};
          for (const key of ["report", "day_of_month", "recipients"] as const) {
            const text = failure.fieldErrors[key]?.[0];
            if (text) fields[key] = text;
          }
          setErrors(fields);
        },
      },
    );
  }

  return (
    <>
      <DialogBody>
        <form
          id="schedule-form"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {save.isError && Object.keys(errors).length === 0 && (
            <Alert tone="danger" role="alert">
              {message(save.error)}
            </Alert>
          )}
          <Field id="schedule-report" label="Report" required error={errors.report}>
            {(props) => (
              <NativeSelect
                {...props}
                disabled={schedule !== null}
                value={values.report}
                onChange={(event) => set({ report: event.target.value })}
              >
                <option value="">Choose a report</option>
                {emailable.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.title}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {report && (report.params.includes("class") || report.needs_class) && (
            <Field
              id="schedule-class"
              label="Class"
              optional={!report.needs_class}
              required={report.needs_class}
              error={errors.class}
            >
              {(props) => (
                <NativeSelect
                  {...props}
                  value={values.class}
                  onChange={(event) => set({ class: event.target.value })}
                >
                  <option value="">{report.needs_class ? "Choose a class" : "Every class"}</option>
                  {options.classes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          {report?.params.includes("period") && (
            <Field id="schedule-period" label="Covering">
              {(props) => (
                <NativeSelect
                  {...props}
                  value={values.period}
                  onChange={(event) =>
                    set({ period: event.target.value === "year" ? "year" : "term" })
                  }
                >
                  <option value="term">The current term</option>
                  <option value="year">The current year</option>
                </NativeSelect>
              )}
            </Field>
          )}
          <FieldSet legend="How often">
            <div className="flex flex-wrap gap-x-6">
              {(
                [
                  ["weekly", "Weekly"],
                  ["monthly", "Monthly"],
                ] as const
              ).map(([frequency, label]) => (
                <label
                  key={frequency}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
                >
                  <input
                    type="radio"
                    name="schedule-frequency"
                    className="size-5 accent-success"
                    checked={values.frequency === frequency}
                    onChange={() => set({ frequency })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </FieldSet>
          {values.frequency === "weekly" ? (
            <Field id="schedule-weekday" label="On">
              {(props) => (
                <NativeSelect
                  {...props}
                  value={values.weekday}
                  onChange={(event) => set({ weekday: event.target.value })}
                >
                  {WEEKDAYS.map((day, index) => (
                    <option key={day} value={String(index)}>
                      {day}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          ) : (
            <Field
              id="schedule-day"
              label="Day of the month"
              error={errors.day_of_month}
              hint="1 to 28, so it comes every month."
            >
              {(props) => (
                <NativeSelect
                  {...props}
                  value={values.day_of_month}
                  onChange={(event) => set({ day_of_month: event.target.value })}
                >
                  {Array.from({ length: 28 }, (_, index) => String(index + 1)).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field
            id="schedule-recipients"
            label="Send to"
            required
            error={errors.recipients}
            hint={`Up to ${MAX_RECIPIENTS} email addresses, separated by commas.`}
          >
            {(props) => (
              <Textarea
                {...props}
                rows={2}
                value={values.recipients}
                onChange={(event) => set({ recipients: event.target.value })}
              />
            )}
          </Field>
          <Checkbox
            checked={values.active}
            onChange={(event) => set({ active: event.target.checked })}
            label="Active"
            description="Untick to pause it without losing the settings."
          />
          <p className="font-sans text-caption text-muted">
            It’s emailed in the morning as a CSV for the current term, with what your role can see
            then.
          </p>
        </form>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="schedule-form" loading={save.isPending} loadingText="Saving…">
          Save
        </Button>
      </DialogFooter>
    </>
  );
}

/** Scheduled reports: emailed weekly or monthly as CSV (04/06). */
export function ScheduledPage() {
  const { account } = useSession();
  const catalogue = useCatalogue();
  const schedules = useSchedules();
  const remove = useDeleteSchedule();
  const sendNow = useSendNow();
  const [editing, setEditing] = useState<{ schedule: Schedule | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const reports = (catalogue.data?.sections ?? []).flatMap((section) => section.reports);
  const problem = remove.error ?? sendNow.error;
  const whole = account.role.data_scope === "all";

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Scheduled reports"
        description={
          whole
            ? "Reports emailed weekly or monthly, set up by anyone at the school."
            : "Your reports, emailed weekly or monthly."
        }
        actions={
          reports.length > 0 ? (
            <Button onClick={() => setEditing({ schedule: null })}>
              <Plus aria-hidden="true" /> Schedule a report
            </Button>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-5">
        <Link
          href="/reports"
          className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> All reports
        </Link>
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {message(problem)}
          </Alert>
        )}
        {schedules.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : schedules.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the scheduled reports">
            {schedules.error.message}
          </Alert>
        ) : schedules.data.length === 0 ? (
          <p className={`${card} text-center font-sans text-body-sm text-muted`}>
            No scheduled reports yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {schedules.data.map((schedule) => (
              <li key={schedule.id} className={`${card} flex flex-wrap items-start gap-4`}>
                <div className="flex min-w-0 flex-1 flex-col gap-1 font-sans">
                  <p className="text-body font-bold text-ink">
                    {schedule.title}
                    {!schedule.active && (
                      <Badge tone="neutral" className="ms-2">
                        Paused
                      </Badge>
                    )}
                  </p>
                  <p className="text-body-sm text-ink-soft">{`${describeSchedule(schedule)} · to ${schedule.recipients.join(", ")}`}</p>
                  <p className="text-caption text-muted">
                    {[
                      whole && schedule.owner ? `Set up by ${schedule.owner}` : "",
                      schedule.last_sent_on
                        ? `Last sent ${longDate(schedule.last_sent_on)}`
                        : "Not sent yet",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {schedule.last_error && (
                    <p className="text-caption text-danger-ink">{`Last time: ${schedule.last_error}`}</p>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
                    <Ellipsis aria-hidden="true" className="size-5" />
                    <span className="sr-only">{`Actions for ${schedule.title}`}</span>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => setEditing({ schedule })}>
                      <Pencil aria-hidden="true" /> Change
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() =>
                        sendNow.mutate(schedule.id, {
                          onSuccess: () =>
                            setNotice(
                              `${schedule.title} is sent to ${schedule.recipients.join(", ")}.`,
                            ),
                        })
                      }
                    >
                      <Send aria-hidden="true" /> Send now
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      tone="danger"
                      onSelect={() =>
                        remove.mutate(schedule.id, {
                          onSuccess: () => setNotice(`${schedule.title} is no longer scheduled.`),
                        })
                      }
                    >
                      <Trash2 aria-hidden="true" /> Stop sending
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent
          title={editing?.schedule ? `Change ${editing.schedule.title}` : "Schedule a report"}
        >
          {editing && (
            <ScheduleForm
              key={editing.schedule?.id ?? "new"}
              schedule={editing.schedule}
              reports={reports}
              onDone={(text) => {
                setNotice(text);
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
