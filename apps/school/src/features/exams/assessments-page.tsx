"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { CalendarDays, Ellipsis, NotebookPen, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { AssessmentDialog } from "./assessment-dialog";
import { useAssessments, useDeleteAssessment, useExamOptions, type Assessment } from "./api";
import { ASSESSMENT_STATUS, assessmentDates, progressPercent, weightLabel } from "./exams";
import { ExamsFrame } from "./exams-frame";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";
const STATUSES = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "grading", label: "Grading" },
  { value: "published", label: "Published" },
];

function DeleteDialog({
  assessment,
  onOpenChange,
  onDone,
}: {
  assessment: Assessment | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const remove = useDeleteAssessment();
  return (
    <Dialog
      open={assessment !== null}
      onOpenChange={(open) => {
        if (!open) remove.reset();
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={assessment ? `Delete ${assessment.name}?` : "Delete assessment"}
        description="Only an assessment without scores can be deleted."
      >
        <DialogBody>
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {remove.error.message || FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={remove.isPending}
            loadingText="Deleting…"
            onClick={() =>
              assessment &&
              remove.mutate(assessment.id, {
                onSuccess: () => {
                  onDone(`${assessment.name} is deleted.`);
                  onOpenChange(false);
                },
              })
            }
          >
            Delete assessment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Assessments() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const status = params.get("status") ?? "";
  const options = useExamOptions(term);
  const [editing, setEditing] = useState<{ assessment: Assessment | null } | null>(null);
  const [deleting, setDeleting] = useState<Assessment | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
  const applySearch = useCallback((q: string) => change({ q: q.trim() }), [change]);
  const [q, setQ] = useSearchBox(params.get("q") ?? "", applySearch);
  const list = useAssessments({
    term: term || undefined,
    status: status || undefined,
    q: (params.get("q") ?? "") || undefined,
  });
  const weights = list.data?.weights ?? null;
  const rows = list.data?.results ?? [];

  return (
    <ExamsFrame
      tab="assessments"
      eyebrow="Academics / Exams & results"
      title="Exams & assessments"
      description={
        list.data
          ? [
              list.data.term.name,
              weights ? `Class score ${weights.class}% · Exam ${weights.exam}%` : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      actions={
        can("exams", "create") ? (
          <Button
            onClick={() => {
              setMessage(null);
              setEditing({ assessment: null });
            }}
          >
            <Plus aria-hidden="true" /> New assessment
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6">
        <div role="status" className={message ? "" : "sr-only"}>
          {message && <Alert tone="success">{message}</Alert>}
        </div>
        <section
          aria-label="Assessments"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-56 flex-1 sm:max-w-sm">
              <label htmlFor="assessment-search" className="sr-only">
                Search assessments
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
              />
              <Input
                id="assessment-search"
                type="search"
                className="ps-11"
                placeholder="Search assessments"
                value={q}
                onChange={(event) => setQ(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="assessment-status" className="font-sans text-label text-muted">
                Status
              </label>
              <NativeSelect
                id="assessment-status"
                className="w-auto min-w-36"
                value={status}
                onChange={(event) => change({ status: event.target.value })}
              >
                {STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {options.data && options.data.terms.length > 1 && (
              <div className="flex flex-col gap-1">
                <label htmlFor="assessment-term-filter" className="font-sans text-label text-muted">
                  Term
                </label>
                <NativeSelect
                  id="assessment-term-filter"
                  className="w-auto min-w-40"
                  value={term || options.data.term.id}
                  onChange={(event) => change({ term: event.target.value })}
                >
                  {options.data.terms.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </div>
          {list.isPending ? (
            <Skeleton className="h-64 rounded-xl" />
          ) : list.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load the assessments">
              {list.error.message}
            </Alert>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              {q || status ? "No assessment matches." : "No assessments this term yet."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[56rem] border-collapse text-left font-sans">
                <caption className="sr-only">Assessments</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {["Assessment", "Type", "Classes", "Date", "Weight", "Progress", "Status"].map(
                      (name) => (
                        <th key={name} scope="col" className={th}>
                          {name}
                        </th>
                      ),
                    )}
                    <th scope="col" className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const done = progressPercent(row.progress);
                    return (
                      <tr key={row.id} className="border-b border-line last:border-0">
                        <th scope="row" className={`${td} font-bold`}>
                          {row.name}
                          {row.subject && (
                            <span className="block text-caption font-normal text-muted">
                              {row.subject.name}
                            </span>
                          )}
                        </th>
                        <td className={`${td} text-ink-soft`}>{row.kind_label}</td>
                        <td className={`${td} text-ink-soft`}>{row.classes_label}</td>
                        <td className={`${td} text-ink-soft`}>{assessmentDates(row, dayMonth)}</td>
                        <td className={`${td} text-ink-soft`}>{weightLabel(row)}</td>
                        <td className={td}>
                          <div className="flex items-center gap-2">
                            <div
                              className="h-2 w-28 overflow-hidden rounded-full bg-surface-sunken"
                              aria-hidden="true"
                            >
                              <div
                                className={done >= 100 ? "h-full bg-success" : "h-full bg-accent"}
                                style={{ width: `${done}%` }}
                              />
                            </div>
                            <span className="sr-only">{`${row.progress.scored} of ${row.progress.expected} scores entered`}</span>
                          </div>
                        </td>
                        <td className={td}>
                          <Badge tone={ASSESSMENT_STATUS[row.status] ?? "neutral"}>
                            {row.status_label || row.status}
                          </Badge>
                        </td>
                        <td className={`${td} text-right`}>
                          {
                            <DropdownMenu>
                              <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
                                <Ellipsis aria-hidden="true" className="size-5" />
                                <span className="sr-only">{`Actions for ${row.name}`}</span>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                {can("exams", "edit") && row.can_change && (
                                  <DropdownMenuItem
                                    onSelect={() => {
                                      setMessage(null);
                                      setEditing({ assessment: row });
                                    }}
                                  >
                                    <Pencil aria-hidden="true" /> Edit
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onSelect={() =>
                                    router.push(
                                      `/exams/timetable?assessment=${row.id}${term ? `&term=${term}` : ""}`,
                                    )
                                  }
                                >
                                  <CalendarDays aria-hidden="true" /> Exam timetable
                                </DropdownMenuItem>
                                {row.can_change &&
                                  (can("exams", "delete") || can("exams", "create")) && (
                                    <DropdownMenuItem
                                      tone="danger"
                                      onSelect={() => setDeleting(row)}
                                    >
                                      <Trash2 aria-hidden="true" /> Delete
                                    </DropdownMenuItem>
                                  )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="font-sans text-caption text-muted">
            Scores are entered in each class’s{" "}
            <Link
              href="/exams/gradebook"
              className="inline-flex items-center gap-1 font-bold text-success underline"
            >
              <NotebookPen aria-hidden="true" className="size-4" /> gradebook
            </Link>
            . An assessment is published once every class–subject it covers is approved.
          </p>
        </section>
      </div>
      <AssessmentDialog
        target={editing}
        options={options.data}
        weights={weights}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onDone={setMessage}
      />
      <DeleteDialog
        assessment={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onDone={setMessage}
      />
    </ExamsFrame>
  );
}

/** Exams & assessments (06/06). */
export function AssessmentsPage() {
  return <Assessments />;
}
