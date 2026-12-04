"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Skeleton } from "@repo/ui/skeleton";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Lock, Pencil, Plus, Unlock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { count } from "@/lib/format";

import {
  focusYear,
  isEditable,
  isoDay,
  termDates,
  termState,
  YEAR_BADGE,
  yearDates,
} from "./academic";
import { AcademicFrame } from "./academic-frame";
import { useReopenTerm, useYears } from "./api";
import { termToClose, termToReopen } from "./close-term";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle text-body-sm text-ink";

function ReopenDialog({
  term,
  onOpenChange,
  onDone,
}: {
  term: { id: string; name: string } | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const reopen = useReopenTerm();
  return (
    <Dialog
      open={term !== null}
      onOpenChange={(open) => {
        if (!open) reopen.reset();
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={term ? `Reopen ${term.name}?` : "Reopen term"}
        description="Its attendance and results can be changed again until you close it once more."
      >
        <DialogBody>
          {reopen.isError && (
            <Alert tone="danger" role="alert">
              {reopen.error.message}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={reopen.isPending}
            loadingText="Reopening…"
            onClick={() =>
              term &&
              reopen.mutate(term.id, {
                onSuccess: () => {
                  onDone(`${term.name} is open again.`);
                  onOpenChange(false);
                },
              })
            }
          >
            Reopen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Years() {
  const { can, account } = useSession();
  const years = useYears();
  const canEdit = can("academic_setup", "edit");
  const canClose = canEdit && account.role.data_scope === "all";
  const [reopening, setReopening] = useState<{ id: string; name: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (years.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }
  if (years.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the academic years">
        {years.error.message}
      </Alert>
    );
  }
  const list = [...years.data].sort((a, b) => b.starts_on.localeCompare(a.starts_on));
  const focus = focusYear(list);
  const today = isoDay(new Date());
  const closing = canClose ? termToClose(list) : null;
  const reopenable = canClose ? termToReopen(list) : null;

  return (
    <div className="flex flex-col gap-6">
      <div role="status" className={message ? "" : "sr-only"}>
        {message && <Alert tone="success">{message}</Alert>}
      </div>
      <section aria-labelledby="years-heading" className={card}>
        <h2 id="years-heading" className="font-display text-title text-ink">
          Academic years
        </h2>
        <p className="mt-1 font-sans text-body-sm text-muted">
          Past years stay available for transcripts and reports.
        </p>
        {list.length === 0 ? (
          <p className="mt-6 font-sans text-body-sm text-muted">No academic years yet.</p>
        ) : (
          <div className="relative -mx-3 mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
              <caption className="sr-only">Academic years</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  {["Academic year", "Dates", "Structure", "Students", "Status"].map((name) => (
                    <th key={name} scope="col" className={th}>
                      {name}
                    </th>
                  ))}
                  <th scope="col" className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((year) => {
                  const badge = YEAR_BADGE[year.status] ?? {
                    tone: "neutral" as const,
                    label: year.status_label,
                  };
                  const manage = canEdit && isEditable(year);
                  return (
                    <tr key={year.id} className="border-b border-line last:border-0">
                      <th scope="row" className={`${td} font-bold`}>
                        {year.name}
                      </th>
                      <td className={`${td} text-ink-soft`}>{yearDates(year)}</td>
                      <td className={`${td} text-ink-soft`}>{year.structure}</td>
                      <td className={td}>{count(year.students)}</td>
                      <td className={td}>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                      <td className={`${td} text-right`}>
                        <Button
                          asChild
                          variant={manage ? "outline" : "ghost"}
                          size="sm"
                          className={manage ? undefined : "text-success"}
                        >
                          <Link href={`/academic-setup/years/${year.id}`}>
                            <span aria-hidden="true">{manage ? "Manage" : "View"}</span>
                            <span className="sr-only">{`${manage ? "Manage" : "View"} ${year.name}`}</span>
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {focus && (
        <section aria-labelledby="terms-heading" className={card}>
          <h2 id="terms-heading" className="font-display text-title text-ink">
            {`Terms · ${focus.name}`}
          </h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {focus.terms.map((term) => {
              const state = focus.status === "current" ? termState(term, today) : "next";
              return (
                <li
                  key={term.id}
                  className={cn(
                    "rounded-xl px-4 py-3 font-sans",
                    state === "now"
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-sunken text-ink",
                  )}
                >
                  <p className="text-body font-bold">
                    {term.name}
                    {state === "now" && " · now"}
                    {state === "past" && !term.closed_at && (
                      <span className="font-normal text-muted"> · ended</span>
                    )}
                    {term.closed_at && <span className="font-normal text-muted"> · closed</span>}
                  </p>
                  <p className={cn("text-body-sm", state === "now" ? "" : "text-ink-soft")}>
                    {termDates(term)}
                  </p>
                  {term.break_starts_on && term.break_ends_on && (
                    <p className={cn("text-caption", state === "now" ? "" : "text-muted")}>
                      {`Mid-term break ${termDates({ starts_on: term.break_starts_on, ends_on: term.break_ends_on })}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          {(canEdit && isEditable(focus)) || closing || reopenable ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {closing && closing.year.id === focus.id && (
                <Button asChild>
                  <Link href={`/academic-setup/close-term?term=${closing.term.id}`}>
                    <Lock aria-hidden="true" /> {`Close ${closing.term.name}`}
                  </Link>
                </Button>
              )}
              {reopenable && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setMessage(null);
                    setReopening({ id: reopenable.id, name: reopenable.name });
                  }}
                >
                  <Unlock aria-hidden="true" /> {`Reopen ${reopenable.name}`}
                </Button>
              )}
              {canEdit && isEditable(focus) && (
                <Button asChild variant="outline">
                  <Link href={`/academic-setup/years/${focus.id}`}>
                    <Pencil aria-hidden="true" />{" "}
                    {focus.terms.length < 4 ? "Add or change terms" : "Change terms"}
                  </Link>
                </Button>
              )}
            </div>
          ) : null}
        </section>
      )}
      <ReopenDialog
        term={reopening}
        onOpenChange={(open) => {
          if (!open) setReopening(null);
        }}
        onDone={setMessage}
      />
    </div>
  );
}

/** Academic setup → Years & terms (06/01). */
export function YearsPage() {
  const { can } = useSession();
  return (
    <AcademicFrame
      tab="years"
      actions={
        can("academic_setup", "edit") ? (
          <Button asChild>
            <Link href="/academic-setup/years/new">
              <Plus aria-hidden="true" /> New academic year
            </Link>
          </Button>
        ) : undefined
      }
    >
      <Years />
    </AcademicFrame>
  );
}
