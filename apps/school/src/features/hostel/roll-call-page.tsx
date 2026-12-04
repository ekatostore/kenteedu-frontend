"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { isoDay } from "@/features/transport/transport";
import { clock } from "@/lib/format";

import { useRollCall, useSaveRollCall, type RollSheet } from "./api";
import { failureText } from "./dialogs";
import { card } from "./exeats";
import { ROLL_STATUSES, rollCount } from "./hostel";

const TONES: Record<string, "brand" | "danger" | "outline"> = {
  present: "brand",
  absent: "danger",
};

function Sheet({ id, sheet }: { id: string; sheet: RollSheet }) {
  const save = useSaveRollCall(id);
  const [marks, setMarks] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(
      sheet.boarders.map((row) => [row.student.id, row.status ?? (row.on_exeat ? "exeat" : null)]),
    ),
  );
  const [saved, setSaved] = useState<"" | "saved" | "submitted">("");
  const count = rollCount(sheet.boarders.map((row) => marks[row.student.id]));

  const send = (submit: boolean) => {
    const list = Object.entries(marks)
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([student, status]) => ({ student, status }));
    save.mutate(
      { date: sheet.date, marks: list, submit },
      { onSuccess: () => setSaved(submit ? "submitted" : "saved") },
    );
  };
  const mark = (student: string, value: string) => {
    setSaved("");
    setMarks((current) => ({ ...current, [student]: value }));
  };

  if (sheet.boarders.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        Nobody boards here.
      </p>
    );
  }
  const roomName = (index: number) => sheet.boarders[index]?.room?.name ?? "No room";
  return (
    <section aria-label="Boarders" className={cn(card, "flex flex-col gap-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-body-sm text-ink" aria-live="polite">
          <span className="font-bold">{`${count.present} present`}</span>
          {count.absent > 0 && (
            <span className="font-bold text-danger-ink">{` · ${count.absent} absent`}</span>
          )}
          {` · ${count.marked} of ${sheet.boarders.length} marked`}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSaved("");
            setMarks((current) =>
              Object.fromEntries(
                sheet.boarders.map((row) => [
                  row.student.id,
                  current[row.student.id] ?? (row.on_exeat ? "exeat" : "present"),
                ]),
              ),
            );
          }}
        >
          Mark the rest present
        </Button>
      </div>
      {sheet.submitted_at && (
        <Alert tone="success">
          {`Submitted at ${clock(sheet.submitted_at)}. Changes you save now are kept; nobody is told again.`}
        </Alert>
      )}
      <ul className="flex flex-col">
        {sheet.boarders.map((row, index) => {
          const value = marks[row.student.id];
          const heading = roomName(index);
          const first = index === 0 || heading !== roomName(index - 1);
          return (
            <li key={row.id} className="flex flex-col">
              {first && (
                <h2 className="mt-2 border-b border-line pb-2 font-sans text-caption font-bold text-muted uppercase first:mt-0">
                  {heading}
                </h2>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 last:border-0">
                <div className="min-w-0 font-sans">
                  <p className="text-body font-bold text-ink">
                    {row.student.full_name}
                    {row.on_exeat && (
                      <Badge tone="warning" className="ms-2 align-middle">
                        On exeat
                      </Badge>
                    )}
                  </p>
                  <p className="text-body-sm text-ink-soft">
                    {[row.student.class_name, row.bed ? `bed ${row.bed}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label={row.student.full_name}
                  className="flex flex-wrap gap-2"
                >
                  {ROLL_STATUSES.map((status) => (
                    <Button
                      key={status.value}
                      size="sm"
                      role="radio"
                      aria-checked={value === status.value}
                      variant={
                        value === status.value ? (TONES[status.value] ?? "brand") : "outline"
                      }
                      onClick={() => mark(row.student.id, status.value)}
                    >
                      {status.label}
                    </Button>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {save.isError && (
        <Alert tone="danger" role="alert">
          {failureText(save.error)}
        </Alert>
      )}
      {saved === "saved" && <Alert tone="success">Saved. Submit when everyone’s marked.</Alert>}
      {saved === "submitted" && (
        <Alert tone="success">
          {count.absent > 0
            ? "Submitted. The house staff and the hostel office have been told who’s absent."
            : "Submitted. Everyone’s accounted for."}
        </Alert>
      )}
      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        <Button
          variant="outline"
          loading={save.isPending && save.variables?.submit === false}
          disabled={count.marked === 0}
          onClick={() => send(false)}
        >
          Save for now
        </Button>
        {!sheet.submitted_at && (
          <Button
            loading={save.isPending && save.variables?.submit === true}
            disabled={!count.complete}
            onClick={() => send(true)}
          >
            Submit roll call
          </Button>
        )}
      </div>
    </section>
  );
}

function RollCall({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [today] = useState(() => isoDay(new Date()));
  const date = params.get("date") || today;
  const sheet = useRollCall(id, date);
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={`/hostel/${id}`} className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {sheet.data?.hostel.name ?? "Hostel"}
          </Link>
        }
        title="Roll call"
        description="Each night: who is in. Boarders out on exeat are marked for you. Submitting tells the house staff and the hostel office about anyone absent."
      />
      <div className="flex flex-col gap-6">
        <div className={cn(card, "flex flex-wrap items-end gap-5")}>
          <Field id="roll-date" label="Night of" className="w-44">
            {(control) => (
              <Input
                {...control}
                type="date"
                max={today}
                value={date}
                onChange={(event) => {
                  const next = event.target.value;
                  router.replace(next && next !== today ? `${pathname}?date=${next}` : pathname, {
                    scroll: false,
                  });
                }}
              />
            )}
          </Field>
          {sheet.data?.submitted_at ? (
            <Badge tone="success">Submitted</Badge>
          ) : sheet.data ? (
            <Badge>Not submitted</Badge>
          ) : null}
        </div>
        {sheet.isPending ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : sheet.isError ? (
          <Alert tone="danger" role="alert">
            {sheet.error.message}
          </Alert>
        ) : (
          <Sheet key={date} id={id} sheet={sheet.data} />
        )}
      </div>
    </>
  );
}

/** A hostel's nightly roll call (/hostel/[id]/roll-call?date=), for its house staff. */
export function RollCallPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="hostel">
      <RollCall id={id} />
    </RequiresAccess>
  );
}
