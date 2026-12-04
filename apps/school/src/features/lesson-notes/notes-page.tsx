"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Switch } from "@repo/ui/switch";
import { ChevronLeft, ChevronRight, Plus, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useNoteOptions,
  useNotes,
  useOverview,
  useSaveNoteSettings,
  type NoteOptions,
  type NoteSummary,
} from "./api";
import {
  defaultWeek,
  dueLine,
  OVERVIEW_LABEL,
  shortDate,
  shiftWeek,
  STATUS_TONE,
} from "./lesson-notes";

type Tab = "mine" | "review" | "overview";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";

const MINE_CHIPS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "returned", label: "Sent back" },
  { value: "submitted", label: "Waiting" },
  { value: "approved", label: "Approved" },
] as const;

const REVIEW_CHIPS = [
  { value: "submitted", label: "Waiting for review" },
  { value: "returned", label: "Sent back" },
  { value: "approved", label: "Approved" },
  { value: "all", label: "All" },
] as const;

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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

function NotesTable({ notes, reviewing }: { notes: NoteSummary[]; reviewing: boolean }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[44rem]">
        <caption className="sr-only">Lesson notes</caption>
        <thead>
          <tr className="border-b border-line">
            {reviewing && <th className={th}>Teacher</th>}
            <th className={th}>Week</th>
            <th className={th}>Subject and classes</th>
            <th className={th}>Status</th>
            <th className={th}>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr key={note.id} className="border-b border-line last:border-0">
              {reviewing && <td className={cn(td, "font-bold")}>{note.teacher.full_name}</td>}
              <td className={td}>{note.week.label}</td>
              <td className={td}>
                <span className="font-bold">{note.subject.name}</span>
                <span className="block text-ink-soft">{note.classes_label}</span>
                {note.strand && (
                  <span className="block text-caption text-muted">
                    {[note.strand, note.sub_strand].filter(Boolean).join(" · ")}
                  </span>
                )}
              </td>
              <td className={td}>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone={STATUS_TONE[note.status] ?? "neutral"}>{note.status_label}</Badge>
                  {note.submitted_late && note.status !== "draft" && (
                    <Badge tone="warning">Late</Badge>
                  )}
                </span>
                <span
                  className={cn(
                    "mt-1 block text-caption",
                    note.overdue ? "font-bold text-danger-ink" : "text-muted",
                  )}
                >
                  {dueLine(note)}
                </span>
              </td>
              <td className={cn(td, "text-right")}>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/lesson-notes/${note.id}`}>
                    {note.can_edit ? "Edit" : note.can_review ? "Review" : "Open"}
                    <span className="sr-only">{` ${note.subject.name}, ${note.week.label}`}</span>
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NoteList({ options, tab }: { options: NoteOptions; tab: "mine" | "review" }) {
  const { params, change } = useQueryState();
  const reviewing = tab === "review";
  const rawStatus = params.get("status");
  const status = rawStatus ?? (reviewing ? "submitted" : "");
  const week = params.get("week") ?? "";
  const page = params.get("page") ?? "";
  const list = useNotes({
    view: tab,
    status: status === "all" ? undefined : status || undefined,
    week: week || undefined,
    page: page || undefined,
  });
  const chips = reviewing ? REVIEW_CHIPS : MINE_CHIPS;
  return (
    <section aria-label={reviewing ? "Notes to review" : "My lesson notes"} className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <FilterChips
          label="Status"
          chips={chips.map((chip) => ({ value: chip.value, label: chip.label }))}
          value={status}
          onChange={(value) => change({ status: value, page: "" })}
          className="flex-1"
        />
        <Field id="notes-week" label="Week" className="min-w-48">
          {(control) => (
            <NativeSelect
              {...control}
              value={week}
              onChange={(event) => change({ week: event.target.value, page: "" })}
            >
              <option value="">{`All weeks of ${options.term.name}`}</option>
              {options.weeks.map((item) => (
                <option key={item.starts_on} value={item.starts_on}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <div className="mt-5">
        {list.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert">
            {list.error.message}
          </Alert>
        ) : list.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {reviewing
              ? status === "submitted"
                ? "Nothing is waiting for your review."
                : "No notes match."
              : status || week
                ? "No notes match."
                : "You haven’t written any lesson notes yet."}
          </p>
        ) : (
          <>
            <NotesTable notes={list.data.results} reviewing={reviewing} />
            {list.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={list.data.page}
                pageSize={list.data.page_size}
                count={list.data.count}
                totalPages={list.data.total_pages}
                noun="notes"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

function WeekOverview({ options }: { options: NoteOptions }) {
  const { params, change } = useQueryState();
  const week = params.get("week") || defaultWeek(options);
  const overview = useOverview(week, true);
  const data = overview.data;
  const index = options.weeks.findIndex((item) => item.starts_on === week);
  return (
    <section aria-label="Week overview" className={card}>
      <div className="flex flex-wrap items-end gap-3">
        <Button
          variant="outline"
          size="sm"
          aria-label="Previous week"
          disabled={index === 0}
          onClick={() => change({ week: shiftWeek(week, -1) })}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Field id="overview-week" label="Week" className="min-w-48">
          {(control) => (
            <NativeSelect
              {...control}
              value={week}
              onChange={(event) => change({ week: event.target.value })}
            >
              {index === -1 && <option value={week}>{`Week of ${shortDate(week)}`}</option>}
              {options.weeks.map((item) => (
                <option key={item.starts_on} value={item.starts_on}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Button
          variant="outline"
          size="sm"
          aria-label="Next week"
          disabled={index === options.weeks.length - 1}
          onClick={() => change({ week: shiftWeek(week, 1) })}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
        {data && (
          <p className="font-sans text-body-sm text-ink-soft">
            {`Due ${shortDate(data.due_on)}`}
            {data.is_break && " · mid-term break"}
          </p>
        )}
      </div>
      {data && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Totals">
          {(["approved", "submitted", "returned", "missing"] as const).map((key) => (
            <li key={key}>
              <Badge tone={STATUS_TONE[key] ?? "neutral"}>
                {`${OVERVIEW_LABEL[key]}: ${data.counts[key]}`}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5">
        {overview.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : overview.isError ? (
          <Alert tone="danger" role="alert">
            {overview.error.message}
          </Alert>
        ) : overview.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            No subject teachers to show. Assign teachers to subjects on each class’s Subjects tab.
          </p>
        ) : (
          <div className="relative -mx-3 overflow-x-auto">
            <table className="w-full min-w-[40rem]">
              <caption className="sr-only">Lesson notes for the week</caption>
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Teacher</th>
                  <th className={th}>Subject and classes</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {overview.data.results.map((row) => (
                  <tr
                    key={`${row.teacher.id}-${row.subject.id}`}
                    className="border-b border-line last:border-0"
                  >
                    <td className={cn(td, "font-bold")}>{row.teacher.full_name}</td>
                    <td className={td}>
                      <span className="font-bold">{row.subject.name}</span>
                      <span className="block text-ink-soft">
                        {row.classes.map((item) => item.name).join(", ")}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>
                          {OVERVIEW_LABEL[row.status] ?? row.status}
                        </Badge>
                        {row.late && <Badge tone="warning">Late</Badge>}
                      </span>
                    </td>
                    <td className={cn(td, "text-right")}>
                      {row.note && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/lesson-notes/${row.note}`}>
                            Open
                            <span className="sr-only">{` ${row.subject.name}, ${row.teacher.full_name}`}</span>
                          </Link>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function SettingsDialog({
  options,
  open,
  onOpenChange,
  onDone,
}: {
  options: NoteOptions;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const save = useSaveNoteSettings();
  const [day, setDay] = useState(String(options.settings.due_weekday));
  const [reminders, setReminders] = useState(options.settings.reminders);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) save.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="When lesson notes are due"
        description="Teachers submit each week’s notes by this day of the week before. Notes submitted after it are marked late."
      >
        <DialogBody>
          {save.isError && (
            <Alert tone="danger" role="alert">
              {save.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <Field id="due-day" label="Due day">
            {(control) => (
              <NativeSelect
                {...control}
                value={day}
                onChange={(event) => setDay(event.target.value)}
              >
                {WEEKDAYS.map((name, index) => (
                  <option key={name} value={String(index)}>
                    {`${name} (the week before)`}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
            <div className="font-sans">
              <p className="text-body font-bold text-ink">Remind teachers</p>
              <p className="text-body-sm text-ink-soft">
                On the due day, teachers with notes still to submit are told in the app and by
                email.
              </p>
            </div>
            <Switch label="Remind teachers" checked={reminders} onCheckedChange={setReminders} />
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={save.isPending}
            loadingText="Saving…"
            onClick={() =>
              save.mutate(
                { due_weekday: Number(day), reminders },
                {
                  onSuccess: (saved) => {
                    onDone(`Lesson notes are now due on ${saved.due_day}.`);
                    onOpenChange(false);
                  },
                },
              )
            }
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Notes() {
  const { can } = useSession();
  const { params, change } = useQueryState();
  const options = useNoteOptions();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const data = options.data;

  const tabs: { key: Tab; label: string }[] = data
    ? [
        ...(data.can_write ? [{ key: "mine" as const, label: "My notes" }] : []),
        ...(data.is_reviewer
          ? [
              { key: "review" as const, label: "To review" },
              { key: "overview" as const, label: "Week overview" },
            ]
          : []),
      ]
    : [];
  const asked = params.get("tab") as Tab | null;
  const tab: Tab | undefined = tabs.find((item) => item.key === asked)?.key ?? tabs[0]?.key;

  return (
    <>
      <PageHeader
        eyebrow="Academics"
        title="Lesson notes"
        description={
          data
            ? `Weekly notes for each subject, due on the ${data.settings.due_day} before the week starts.`
            : "Weekly notes for each subject."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {can("settings", "edit") && data && (
              <Button variant="outline" onClick={() => setSettingsOpen(true)}>
                <Settings2 aria-hidden="true" /> Due day
              </Button>
            )}
            {data?.can_write && data.teaching.length > 0 && (
              <Button asChild>
                <Link href="/lesson-notes/new">
                  <Plus aria-hidden="true" /> New lesson note
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <div role="status" className={notice ? "mb-5" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      {options.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : options.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load lesson notes">
          {options.error.message}
        </Alert>
      ) : tab === undefined ? (
        <Alert tone="info" title="Nothing here for your role">
          Lesson notes are written by subject teachers and reviewed by heads of department and
          admins.
        </Alert>
      ) : (
        <>
          {tabs.length > 1 && (
            <nav aria-label="Lesson notes" className="tab-strip mb-6">
              <ul className="flex min-w-max gap-2">
                {tabs.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-current={item.key === tab ? "page" : undefined}
                      onClick={() => change({ tab: item.key, status: "", week: "", page: "" })}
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
          )}
          {data?.can_write && data.teaching.length === 0 && tab === "mine" && (
            <Alert tone="info" className="mb-5" title="You don’t teach a subject yet">
              You can write lesson notes once an admin makes you the subject teacher of a class.
            </Alert>
          )}
          {tab === "overview" ? (
            <WeekOverview options={options.data} />
          ) : (
            <NoteList key={tab} options={options.data} tab={tab} />
          )}
        </>
      )}
      {data && (
        <SettingsDialog
          key={`${data.settings.due_weekday}-${String(data.settings.reminders)}`}
          options={data}
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onDone={setNotice}
        />
      )}
    </>
  );
}

/** Lesson notes (/lesson-notes): my notes, notes to review, and the week overview. */
export function NotesPage() {
  return (
    <RequiresAccess module="lesson_notes">
      <Notes />
    </RequiresAccess>
  );
}
