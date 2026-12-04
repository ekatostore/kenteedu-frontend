"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, Check, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { clock } from "@/lib/format";

import { useRegister, useSaveRegister, type BoardingSheet } from "./api";
import { isoDay, registerCount, tripNow } from "./transport";
import { card, failureText } from "./transport-page";

const TRIPS = [
  { value: "morning", label: "Morning (to school)" },
  { value: "afternoon", label: "Afternoon (home)" },
];

function Sheet({ id, sheet }: { id: string; sheet: BoardingSheet }) {
  const save = useSaveRegister(id);
  const [marks, setMarks] = useState<Record<string, boolean | null>>(() =>
    Object.fromEntries(sheet.riders.map((rider) => [rider.student.id, rider.boarded])),
  );
  const [saved, setSaved] = useState<"" | "saved" | "submitted">("");
  const count = registerCount(sheet.riders.map((rider) => marks[rider.student.id]));
  const morning = sheet.trip === "morning";

  const send = (submit: boolean) => {
    const list = Object.entries(marks)
      .filter((entry): entry is [string, boolean] => entry[1] !== null && entry[1] !== undefined)
      .map(([student, boarded]) => ({ student, boarded }));
    save.mutate(
      { trip: sheet.trip, date: sheet.date, marks: list, submit },
      { onSuccess: () => setSaved(submit ? "submitted" : "saved") },
    );
  };
  const mark = (student: string, value: boolean) => {
    setSaved("");
    setMarks((current) => ({ ...current, [student]: value }));
  };

  if (sheet.riders.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        Nobody rides this trip.
      </p>
    );
  }
  return (
    <section aria-label="Riders" className={cn(card, "flex flex-col gap-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-body-sm text-ink" aria-live="polite">
          <span className="font-bold">{`${count.boarded} on board`}</span>
          {` · ${count.marked} of ${sheet.riders.length} marked`}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSaved("");
            setMarks(Object.fromEntries(sheet.riders.map((rider) => [rider.student.id, true])));
          }}
        >
          Everyone boarded
        </Button>
      </div>
      {sheet.submitted_at && (
        <Alert tone="success">
          {`Submitted at ${clock(sheet.submitted_at)}. Families were told then; changes you save now aren’t sent again.`}
        </Alert>
      )}
      <ul className="flex flex-col divide-y divide-line">
        {sheet.riders.map((rider) => {
          const value = marks[rider.student.id];
          const time = morning ? rider.stop?.pickup_at : rider.stop?.dropoff_at;
          return (
            <li
              key={rider.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 font-sans">
                <p className="text-body font-bold text-ink">{rider.student.full_name}</p>
                <p className="text-body-sm text-ink-soft">
                  {[rider.student.class_name, rider.stop?.name, time].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div role="group" aria-label={rider.student.full_name} className="flex gap-2">
                <Button
                  size="sm"
                  variant={value === true ? "brand" : "outline"}
                  aria-pressed={value === true}
                  onClick={() => mark(rider.student.id, true)}
                >
                  <Check aria-hidden="true" /> On the bus
                </Button>
                <Button
                  size="sm"
                  variant={value === false ? "danger" : "outline"}
                  aria-pressed={value === false}
                  onClick={() => mark(rider.student.id, false)}
                >
                  <X aria-hidden="true" /> Not on
                </Button>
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
          {morning
            ? "Submitted. Families with the app know their child is on the bus."
            : "Submitted. Families know who’s on the bus home, and get a text for anyone who isn’t."}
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
        {!sheet.submitted_at ? (
          <Button
            loading={save.isPending && save.variables?.submit === true}
            disabled={!count.complete}
            onClick={() => send(true)}
          >
            Submit register
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function Register({ id }: { id: string }) {
  const [today] = useState(() => isoDay(new Date()));
  const [trip, setTrip] = useState<string>(() => tripNow(new Date()));
  const [date, setDate] = useState(today);
  const sheet = useRegister(id, trip, date);
  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href={`/transport/routes/${id}`}
            className="inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {sheet.data?.route.name ?? "Route"}
          </Link>
        }
        title="Boarding register"
        description="Tick who gets on. Submitting tells families with the app; for the trip home, families of a child who didn’t board also get a text."
      />
      <div className="flex flex-col gap-6">
        <div className={cn(card, "flex flex-wrap items-end gap-5")}>
          <FilterChips label="Trip" chips={TRIPS} value={trip} onChange={setTrip} />
          <Field id="register-date" label="Date" className="w-44">
            {(control) => (
              <Input
                {...control}
                type="date"
                max={today}
                value={date}
                onChange={(event) => setDate(event.target.value || today)}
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
          <Sheet key={`${trip}-${date}`} id={id} sheet={sheet.data} />
        )}
      </div>
    </>
  );
}

/** A route's boarding register (/transport/routes/[id]/register), for its crew and the office. */
export function RegisterPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="transport">
      <Register id={id} />
    </RequiresAccess>
  );
}
