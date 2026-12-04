"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { CalendarCheck, CircleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { shortDay } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import {
  useHosts,
  useScheduleDemo,
  type Demo,
  type DemoInput,
  type Host,
  type RequestDetail,
} from "./api";
import { changeError } from "./owner-stage-card";
import {
  dateProblem,
  DURATIONS,
  endTime,
  firstBookableDay,
  ghanaToday,
  latestDay,
  slotsFor,
  type Slot,
} from "./slots";

const METHODS: { value: Demo["method"]; label: string }[] = [
  { value: "phone", label: "Phone call" },
  { value: "online", label: "Online (Google Meet)" },
  { value: "visit", label: "School visit" },
];

const DURATION_LABELS: Record<number, string> = {
  30: "30 minutes",
  45: "45 minutes",
  60: "1 hour",
};

type Problems = Partial<
  Record<"date" | "start_time" | "host" | "meeting_link" | "duration_minutes", string>
>;

function methodFrom(contactMethod: string): Demo["method"] {
  if (contactMethod === "online" || contactMethod === "visit") return contactMethod;
  return "phone";
}

/** The request's owner hosts by default, then whoever is booking, then the first person. */
function defaultHost(hosts: Host[], request: RequestDetail, myId: string): string {
  const ids = hosts.map((host) => host.id).filter((id): id is string => id !== null);
  if (request.owner?.id && ids.includes(request.owner.id)) return request.owner.id;
  if (ids.includes(myId)) return myId;
  return ids[0] ?? "";
}

function SlotPicker({
  slots,
  value,
  onChange,
  error,
  preferred,
}: {
  slots: Slot[];
  value: string;
  onChange: (time: string) => void;
  error?: string;
  preferred: string;
}) {
  const groups = (["morning", "afternoon"] as const).map((period) => ({
    period,
    slots: slots.filter((slot) => slot.period === period),
  }));
  const errorId = "demo-time-error";
  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className="flex min-w-0 flex-col gap-3"
    >
      <legend className="mb-2 text-label text-ink-soft">
        Time
        <span aria-hidden="true" className="text-danger">
          {" "}
          *
        </span>
      </legend>
      {groups.map(
        (group) =>
          group.slots.length > 0 && (
            <div key={group.period} className="flex flex-col gap-2">
              <p className="font-sans text-caption text-muted">
                {group.period === "morning" ? "Morning" : "Afternoon"}
                {preferred === group.period && " · they prefer this"}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {group.slots.map((slot) => (
                  <label key={slot.time} className="relative">
                    <input
                      type="radio"
                      name="demo-time"
                      value={slot.time}
                      checked={value === slot.time}
                      disabled={slot.state !== "free"}
                      onChange={() => onChange(slot.time)}
                      aria-label={
                        slot.state === "booked"
                          ? `${slot.time} (the host is busy)`
                          : slot.state === "past"
                            ? `${slot.time} (already passed)`
                            : undefined
                      }
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-field bg-surface-raised font-sans text-body-sm font-bold text-ink tabular-nums",
                        "peer-checked:border-success peer-checked:bg-success-soft peer-checked:shadow-[inset_0_0_0_1px_var(--color-success)]",
                        "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-success",
                        "peer-disabled:cursor-not-allowed peer-disabled:bg-surface-sunken peer-disabled:text-muted peer-disabled:line-through",
                      )}
                    >
                      {slot.time}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ),
      )}
      {slots.every((slot) => slot.state !== "free") && (
        <p className="font-sans text-body-sm text-muted">
          No free times on this day for this host. Choose another day or host.
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-caption font-semibold text-danger">
          <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}

function DemoForm({
  request,
  onBooked,
}: {
  request: RequestDetail;
  onBooked: (demo: Demo, input: DemoInput, hostName: string) => void;
}) {
  const { staff } = useSession();
  const schedule = useScheduleDemo(request.id);
  const [now] = useState(() => new Date());
  const [method, setMethod] = useState<Demo["method"]>(methodFrom(request.contact_method));
  const [date, setDate] = useState(() => firstBookableDay(now));
  const [duration, setDuration] = useState<number>(30);
  const [chosenTime, setChosenTime] = useState("");
  const [chosenHost, setChosenHost] = useState<string | null>(null);
  const [meetingLink, setMeetingLink] = useState("");
  const [notifySchool, setNotifySchool] = useState(true);
  const canMove = request.stage === "new" || request.stage === "contacted";
  const [moveStage, setMoveStage] = useState(canMove);
  const [problems, setProblems] = useState<Problems>({});
  const [topError, setTopError] = useState<string | null>(null);

  const badDate = dateProblem(date, now);
  const hosts = useHosts(date, badDate === null);
  const hostList = hosts.data?.hosts ?? [];
  const hostId = chosenHost ?? defaultHost(hostList, request, staff.id);
  const host = hostList.find((person) => person.id === hostId);
  const slots = badDate === null ? slotsFor(date, duration, host?.booked ?? [], now) : [];
  // A time that's no longer free (another day, host or length) is quietly unchosen.
  const time = slots.some((slot) => slot.time === chosenTime && slot.state === "free")
    ? chosenTime
    : "";

  const preferred = request.preferred_time;
  const roleAndSchool = [request.contact_role_label, request.school_name]
    .filter(Boolean)
    .join(" · ");
  const prefers =
    preferred === "morning"
      ? "prefers mornings"
      : preferred === "afternoon"
        ? "prefers afternoons"
        : "";

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Problems = {};
    if (badDate) found.date = badDate;
    if (!time && !badDate) found.start_time = "Choose a time.";
    if (!hostId) found.host = "Choose who hosts the demo.";
    setProblems(found);
    setTopError(null);
    if (Object.keys(found).length > 0) return;

    const input: DemoInput = {
      method,
      date,
      start_time: time,
      duration_minutes: duration,
      host: hostId,
      meeting_link: method === "online" ? meetingLink.trim() : "",
      notify_school: notifySchool,
      move_to_demo_booked: canMove && moveStage,
    };
    schedule.mutate(input, {
      onSuccess: (demo) => onBooked(demo, input, host?.full_name ?? "the host"),
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setTopError(FALLBACK_ERROR);
          return;
        }
        const fields: Problems = {};
        for (const key of [
          "date",
          "start_time",
          "host",
          "meeting_link",
          "duration_minutes",
        ] as const) {
          const message = error.fieldErrors[key]?.[0];
          if (message) fields[key] = message;
        }
        setProblems(fields);
        if (Object.keys(fields).length === 0) setTopError(changeError(error));
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        <div className="flex items-center gap-3">
          <Avatar name={request.contact_name} colorKey={request.id} />
          <div className="min-w-0 font-sans">
            <p className="text-body font-bold text-ink">{request.contact_name}</p>
            <p className="text-caption text-muted">
              {[roleAndSchool, prefers].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        {topError && (
          <Alert tone="danger" role="alert">
            {topError}
          </Alert>
        )}

        <fieldset className="min-w-0">
          <legend className="sr-only">How the demo happens</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {METHODS.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 font-sans text-body-sm text-ink"
              >
                <input
                  type="radio"
                  name="demo-method"
                  value={option.value}
                  checked={method === option.value}
                  onChange={() => setMethod(option.value)}
                  className="size-5 cursor-pointer accent-success"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Date"
            required
            error={problems.date ?? (date ? (badDate ?? undefined) : undefined)}
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={date}
                min={ghanaToday(now)}
                max={latestDay(now)}
                onChange={(event) => setDate(event.target.value)}
              />
            )}
          </Field>
          <Field label="Duration" error={problems.duration_minutes}>
            {(control) => (
              <NativeSelect
                {...control}
                value={String(duration)}
                onChange={(event) => setDuration(Number(event.target.value))}
              >
                {DURATIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {DURATION_LABELS[minutes]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>

        {badDate === null && (
          <SlotPicker
            slots={slots}
            value={time}
            onChange={setChosenTime}
            error={problems.start_time}
            preferred={preferred}
          />
        )}

        <Field
          label="Host"
          required
          error={problems.host}
          hint={
            host && host.booked.length > 0
              ? `${host.full_name} has ${host.booked.length} other ${host.booked.length === 1 ? "demo" : "demos"} that day; those times are crossed out.`
              : undefined
          }
        >
          {(control) => (
            <NativeSelect
              {...control}
              value={hostId}
              disabled={hosts.isPending || hostList.length === 0}
              onChange={(event) => setChosenHost(event.target.value)}
            >
              {hosts.isPending && <option value="">Loading the team…</option>}
              {hosts.isError && <option value="">Couldn’t load the team</option>}
              {hostList
                .filter((person): person is Host & { id: string } => person.id !== null)
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.id === staff.id ? `${person.full_name} (you)` : person.full_name}
                  </option>
                ))}
            </NativeSelect>
          )}
        </Field>

        {method === "online" && (
          <Field
            label="Google Meet link"
            optional
            error={problems.meeting_link}
            hint="Sent to the school with the confirmation."
          >
            {(control) => (
              <Input
                {...control}
                type="url"
                inputMode="url"
                value={meetingLink}
                onChange={(event) => setMeetingLink(event.target.value)}
                placeholder="https://meet.google.com/…"
              />
            )}
          </Field>
        )}

        <div className="flex flex-col gap-3">
          <Checkbox
            label="Send confirmation to the school by SMS and email"
            checked={notifySchool}
            onChange={(event) => setNotifySchool(event.target.checked)}
          />
          {canMove && (
            <Checkbox
              label="Move request to “Demo booked”"
              checked={moveStage}
              onChange={(event) => setMoveStage(event.target.checked)}
            />
          )}
        </div>

        {time && host && (
          <p className="font-sans text-body-sm text-muted" aria-live="polite">
            {time}–{endTime(time, duration)} with {host.full_name}.
          </p>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={schedule.isPending} loadingText="Booking…">
          <CalendarCheck aria-hidden="true" /> Book demo
        </Button>
      </DialogFooter>
    </form>
  );
}

export interface ScheduleDemoDialogProps {
  request: RequestDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBooked: (message: string) => void;
}

/** Screen 02/16. The form starts fresh each time it opens. */
export function ScheduleDemoDialog({
  request,
  open,
  onOpenChange,
  onBooked,
}: ScheduleDemoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Schedule a demo" size="md">
        <DemoForm
          request={request}
          onBooked={(demo, input, hostName) => {
            onOpenChange(false);
            const day = shortDay(input.date);
            const told = input.notify_school ? " The school is being sent an SMS and email." : "";
            onBooked(
              `${demo.method_label} booked for ${day} at ${input.start_time} with ${hostName}.${told}`,
            );
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
