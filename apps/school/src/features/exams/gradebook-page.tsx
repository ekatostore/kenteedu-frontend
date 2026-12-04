"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, CloudUpload, Download, Send, Undo2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";

import { useSession } from "@/features/auth/session";
import { PendingNotice } from "@/features/offline/offline-notices";
import { gradebookKey } from "@/features/offline/outbox";
import { usePending } from "@/features/offline/use-outbox";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";

import {
  useApprove,
  useExamOptions,
  useGradebook,
  useGradebookChoices,
  useImportScores,
  useSaveScores,
  useSubmitSheet,
  type Gradebook,
} from "./api";
import {
  sheetStatus,
  cellKey,
  cellProblem,
  cellText,
  remarkChanges,
  scoreChanges,
  settle,
  summaryLine,
} from "./exams";
import { ExamsFrame } from "./exams-frame";
import { SendBackDialog } from "./send-back-dialog";

const AUTOSAVE_MS = 1200;
const th = "px-2 py-3 font-bold whitespace-nowrap";
const control = "flex flex-col gap-1";
const labelClass = "font-sans text-label text-muted";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function ImportSummary({ result }: { result: NonNullable<Gradebook["import"]> }) {
  const notes = [
    result.unmatched_rows.length > 0
      ? `No student matches the admission number on row ${result.unmatched_rows.map(String).join(", ")}.`
      : null,
    result.unknown_columns.length > 0
      ? `These columns were skipped: ${result.unknown_columns.map(String).join(", ")}.`
      : null,
    ...result.problems,
  ].filter((item): item is string => Boolean(item));
  return (
    <Alert
      tone={notes.length > 0 ? "warning" : "success"}
      title={`${result.applied} ${result.applied === 1 ? "score" : "scores"} imported`}
    >
      {notes.length > 0 && (
        <ul className="mt-1 list-disc ps-5">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}

type SaveState = "idle" | "saving" | "saved" | "queued" | "failed";

function saveText(state: SaveState, dirty: boolean): string {
  if (state === "saving") return "Saving…";
  if (state === "failed") return "Couldn’t save";
  if (state === "queued" && !dirty) return "Saved on this phone";
  if (dirty) return "Unsaved changes";
  return state === "saved" ? "Autosaved" : "";
}

const sheetKeys = (book: Gradebook, term: string) => ({
  school_class: book.school_class.id,
  subject: book.subject.id,
  term: term || undefined,
});

function Sheet({
  book,
  term,
  onMessage,
}: {
  book: Gradebook;
  term: string;
  onMessage: (text: string) => void;
}) {
  const { can, account } = useSession();
  const whole = account.role.data_scope === "all";
  const keys = sheetKeys(book, term);
  const { mutateAsync: saveScores } = useSaveScores();
  const submit = useSubmitSheet();
  const importScores = useImportScores();
  const approve = useApprove();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [state, setState] = useState<SaveState>("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [sendingBack, setSendingBack] = useState<string | null>(null);
  const flight = useRef(false);
  const pending = usePending(gradebookKey(book.school_class.id, book.subject.id, term));

  const scoreList = scoreChanges(book, draft);
  const remarkList = remarkChanges(book, remarks);
  const dirty = scoreList.length > 0 || Object.keys(remarkList).length > 0;
  const editable = book.can_edit && can("exams", "edit");
  const title = `${book.school_class.name} · ${book.subject.name}`;

  const flush = useCallback(async () => {
    if (flight.current) return false;
    const scores = scoreChanges(book, draft);
    const changed = remarkChanges(book, remarks);
    if (scores.length === 0 && Object.keys(changed).length === 0) return true;
    const sentDraft = { ...draft };
    const sentRemarks = { ...remarks };
    flight.current = true;
    setState("saving");
    try {
      const saved = await saveScores({ ...sheetKeys(book, term), scores, remarks: changed });
      setDraft((current) => settle(current, sentDraft));
      setRemarks((current) => settle(current, sentRemarks));
      setState(saved.queued ? "queued" : "saved");
      setProblem(null);
      return true;
    } catch (failure) {
      setState("failed");
      setProblem(message(failure));
      return false;
    } finally {
      flight.current = false;
    }
  }, [book, draft, remarks, saveScores, term]);

  // Autosave a moment after the last keystroke.
  useEffect(() => {
    if (!editable || !dirty) return;
    const timer = window.setTimeout(() => void flush(), AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
  }, [dirty, editable, flush]);

  // Warn before leaving with scores that aren't saved yet.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function moveDown(event: KeyboardEvent<HTMLInputElement>, row: number, column: number) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const next = document.getElementById(`cell-${row + 1}-${column}`);
    if (next instanceof HTMLInputElement) next.select();
  }

  async function submitSheet() {
    setProblem(null);
    if (!(await flush())) return;
    submit.mutate(keys, {
      onSuccess: () => onMessage(`${title} is submitted for approval.`),
      onError: (failure) => setProblem(message(failure)),
    });
  }

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      await downloadFile("v1/exams/gradebook/export/", keys, "gradebook.csv");
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setExporting(false);
    }
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    if (!(await flush())) return;
    importScores.mutate({ ...keys, file }, { onError: (failure) => setProblem(message(failure)) });
  }

  const status = sheetStatus(book.sheet.status);
  const badCells = book.rows.flatMap((row) =>
    book.columns.filter((column) => {
      const typed = draft[cellKey(row.student.id, column.id)];
      return typed !== undefined && cellProblem(typed, column.max_score) === "not_a_score";
    }),
  ).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={status.tone}>{book.sheet.status_label || status.label}</Badge>
        {book.teacher && (
          <span className="font-sans text-body-sm text-ink-soft">
            Teacher: {book.teacher.full_name}
          </span>
        )}
        <span className="font-sans text-body-sm text-ink-soft">
          {`${book.scale.name} · Class score ${book.scale.class_weight}% · Exam ${book.scale.exam_weight}%`}
        </span>
        <span
          role="status"
          className={cn(
            "ms-auto rounded-full px-3 py-1 font-sans text-caption font-bold",
            state === "failed"
              ? "bg-danger-soft text-danger-ink"
              : saveText(state, dirty)
                ? "bg-surface-sunken text-ink-soft"
                : "sr-only",
          )}
        >
          {state === "saved" && !dirty && (
            <Check aria-hidden="true" className="me-1 inline size-3.5" />
          )}
          {saveText(state, dirty)}
        </span>
      </div>

      {pending && <PendingNotice status={pending.status} problem={pending.problem} scores />}
      {book.sheet.status === "returned" && book.sheet.return_note && (
        <Alert tone="warning" title="Sent back for changes">
          {book.sheet.return_note}
        </Alert>
      )}
      {book.sheet.status === "submitted" && !whole && (
        <Alert tone="info">
          These scores are waiting for approval, so they can’t be changed. Ask the head teacher to
          send them back if something is wrong.
        </Alert>
      )}
      {book.sheet.status === "approved" && (
        <Alert tone="success">These scores are approved and locked.</Alert>
      )}
      {book.problems.sentence && (book.problems.over_max > 0 || book.problems.missing > 0) && (
        <Alert tone={book.problems.over_max > 0 ? "danger" : "warning"}>
          {book.problems.sentence}
        </Alert>
      )}
      {problem && (
        <Alert tone="danger" role="alert">
          {problem}
        </Alert>
      )}
      {importScores.data?.import && <ImportSummary result={importScores.data.import} />}

      {book.columns.length === 0 ? (
        <Alert tone="info" title="No assessments yet">
          Scores are entered against assessments. Once an assessment for this class is open, it
          shows here as a column.
        </Alert>
      ) : book.rows.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">
          This class has no students.
        </p>
      ) : (
        <section
          aria-label={`Gradebook for ${title}`}
          className="rounded-2xl border border-line bg-surface-raised p-3 sm:p-4"
        >
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans">
              <caption className="sr-only">{`Scores for ${title}`}</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  <th
                    scope="col"
                    className={`${th} sticky left-0 z-[1] min-w-48 bg-surface-raised`}
                  >
                    Student
                  </th>
                  {book.columns.map((column) => (
                    <th key={column.id} scope="col" className={`${th} text-center`}>
                      {column.name}{" "}
                      <span className="font-normal normal-case">/{column.max_score}</span>
                    </th>
                  ))}
                  <th scope="col" className={`${th} text-center`}>
                    Total
                  </th>
                  <th scope="col" className={`${th} text-center`}>
                    Grade
                  </th>
                  <th scope="col" className={th}>
                    Remark
                  </th>
                </tr>
              </thead>
              <tbody>
                {book.rows.map((row, rowIndex) => (
                  <tr key={row.student.id} className="border-b border-line last:border-0">
                    <th
                      scope="row"
                      className="sticky left-0 z-[1] bg-surface-raised px-2 py-2 text-body-sm font-bold text-ink"
                    >
                      {row.student.full_name}
                      {row.student.admission_number && (
                        <span className="block text-caption font-normal text-muted">
                          {row.student.admission_number}
                        </span>
                      )}
                    </th>
                    {book.columns.map((column, columnIndex) => {
                      const key = cellKey(row.student.id, column.id);
                      const saved = cellText(row.scores[column.id]);
                      const value = draft[key] ?? saved;
                      const issue =
                        cellProblem(value, column.max_score) ??
                        (draft[key] === undefined && row.over_max.includes(column.id)
                          ? "over_max"
                          : null);
                      const label = `${column.name} for ${row.student.full_name}`;
                      return (
                        <td key={column.id} className="px-1 py-2 text-center">
                          {editable ? (
                            <>
                              <input
                                id={`cell-${rowIndex}-${columnIndex}`}
                                aria-label={label}
                                aria-invalid={issue ? true : undefined}
                                aria-describedby={issue ? `${key}-issue` : undefined}
                                inputMode="decimal"
                                autoComplete="off"
                                className={cn(
                                  "h-10 w-16 rounded-lg border bg-surface-raised px-2 text-center text-body-sm text-ink tabular-nums focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-success",
                                  issue ? "border-2 border-danger bg-danger-soft" : "border-field",
                                )}
                                value={value}
                                onChange={(event) => {
                                  const text = event.target.value;
                                  setDraft((current) => ({ ...current, [key]: text }));
                                }}
                                onKeyDown={(event) => moveDown(event, rowIndex, columnIndex)}
                              />
                              {issue && (
                                <span id={`${key}-issue`} className="sr-only">
                                  {issue === "over_max"
                                    ? `Above the maximum of ${column.max_score}`
                                    : "Not a score. Type a number, AB or EX."}
                                </span>
                              )}
                            </>
                          ) : (
                            <span
                              className={cn(
                                "text-body-sm tabular-nums",
                                issue ? "font-bold text-danger-ink" : "text-ink",
                              )}
                            >
                              {saved || "—"}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-2 py-2 text-center text-body-sm font-bold text-ink tabular-nums">
                      {row.total ?? "—"}
                    </td>
                    <td className="px-2 py-2 text-center text-body-sm font-bold text-ink">
                      {row.grade ?? "—"}
                    </td>
                    <td className="px-2 py-2">
                      {editable ? (
                        <input
                          aria-label={`Remark for ${row.student.full_name}`}
                          maxLength={120}
                          autoComplete="off"
                          className="h-10 w-full min-w-40 rounded-lg border border-field bg-surface-raised px-3 text-body-sm text-ink placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-success"
                          placeholder={row.remark}
                          value={remarks[row.student.id] ?? row.own_remark}
                          onChange={(event) => {
                            const text = event.target.value;
                            setRemarks((current) => ({ ...current, [row.student.id]: text }));
                          }}
                        />
                      ) : (
                        <span className="text-body-sm text-ink-soft">
                          {row.own_remark || row.remark || "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {editable && (
            <p className="mt-3 px-2 font-sans text-caption text-muted">
              Type AB for absent or EX for exempt. Enter moves down a row. Totals and grades update
              as each change saves.
              {badCells > 0 &&
                ` ${badCells} ${badCells === 1 ? "cell isn’t" : "cells aren’t"} a score and won’t save until fixed.`}
            </p>
          )}
        </section>
      )}

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md lg:flex-row lg:items-center">
        <p className="font-sans text-body-sm text-ink-soft lg:me-auto">
          {summaryLine(book.summary)}
        </p>
        <div className="flex flex-wrap gap-2">
          {editable && (
            <label
              htmlFor="gradebook-import"
              className="hover-tint inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success"
            >
              <CloudUpload aria-hidden="true" className="size-5" />
              {importScores.isPending ? "Importing…" : "Import from Excel"}
              <input
                id="gradebook-import"
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="sr-only"
                disabled={importScores.isPending}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  void importFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          )}
          {can("exams", "export") && (
            <Button
              variant="outline"
              loading={exporting}
              loadingText="Exporting…"
              onClick={() => void exportCsv()}
            >
              <Download aria-hidden="true" /> Export
            </Button>
          )}
          {editable && (
            <>
              <Button
                variant="outline"
                loading={state === "saving" && !submit.isPending}
                loadingText="Saving…"
                disabled={!dirty}
                onClick={() => void flush()}
              >
                Save draft
              </Button>
              <Button
                loading={submit.isPending}
                loadingText="Submitting…"
                onClick={() => void submitSheet()}
              >
                <Send aria-hidden="true" /> Submit for approval
              </Button>
            </>
          )}
          {whole && book.sheet.status === "submitted" && book.sheet.id && (
            <>
              <Button variant="outline" onClick={() => setSendingBack(book.sheet.id)}>
                <Undo2 aria-hidden="true" /> Send back
              </Button>
              <Button
                variant="brand"
                loading={approve.isPending}
                loadingText="Approving…"
                onClick={() =>
                  book.sheet.id &&
                  approve.mutate([book.sheet.id], {
                    onSuccess: () => onMessage(`${title} is approved.`),
                    onError: (failure) => setProblem(message(failure)),
                  })
                }
              >
                <Check aria-hidden="true" /> Approve
              </Button>
            </>
          )}
        </div>
      </div>
      <SendBackDialog
        sheet={sendingBack}
        title={title}
        onOpenChange={(open) => {
          if (!open) setSendingBack(null);
        }}
        onDone={onMessage}
      />
    </div>
  );
}

function GradebookView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { account } = useSession();
  const whole = account.role.data_scope === "all";
  const classId = params.get("class") ?? "";
  const subject = params.get("subject") ?? "";
  const term = params.get("term") ?? "";
  const options = useExamOptions(term);
  const choices = useGradebookChoices(term);
  const book = useGradebook(classId, subject, term);
  const [notice, setNotice] = useState<string | null>(null);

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

  const pick = (next: Record<string, string>) => {
    setNotice(null);
    change(next);
  };

  const list = choices.data?.results ?? [];
  // A teacher lands on their first class–subject; whole-school staff choose.
  const loaded = choices.data;
  useEffect(() => {
    if (classId || !loaded) return;
    const first =
      loaded.results.find((item) => item.mine) ?? (whole ? undefined : loaded.results[0]);
    if (first) change({ class: first.school_class.id, subject: first.subject.id });
  }, [change, classId, loaded, whole]);

  const classes = [
    ...new Map(list.map((item) => [item.school_class.id, item.school_class])).values(),
  ];
  const subjects = list
    .filter((item) => item.school_class.id === classId)
    .map((item) => item.subject);
  const terms = options.data?.terms ?? [];

  return (
    <ExamsFrame
      tab="gradebook"
      eyebrow="Academics / Exams & results"
      title="Gradebook"
      description={
        book.data
          ? `${book.data.school_class.name} · ${book.data.subject.name} · ${book.data.term.name}`
          : "Enter and check scores for a class and subject."
      }
    >
      <div className="flex flex-col gap-5">
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className={control}>
            <label htmlFor="gradebook-class" className={labelClass}>
              Class
            </label>
            <NativeSelect
              id="gradebook-class"
              className="w-auto min-w-44"
              value={classId}
              disabled={choices.isPending}
              onChange={(event) => {
                const next = event.target.value;
                const keep = list.some(
                  (item) => item.school_class.id === next && item.subject.id === subject,
                );
                const firstSubject =
                  list.find((item) => item.school_class.id === next)?.subject.id ?? "";
                pick({ class: next, subject: keep ? subject : firstSubject });
              }}
            >
              <option value="">Choose a class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className={control}>
            <label htmlFor="gradebook-subject" className={labelClass}>
              Subject
            </label>
            <NativeSelect
              id="gradebook-subject"
              className="w-auto min-w-48"
              value={subject}
              disabled={!classId}
              onChange={(event) => pick({ subject: event.target.value })}
            >
              <option value="">Choose a subject</option>
              {subjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          {terms.length > 1 && options.data && (
            <div className={control}>
              <label htmlFor="gradebook-term" className={labelClass}>
                Term
              </label>
              <NativeSelect
                id="gradebook-term"
                className="w-auto min-w-40"
                value={term || options.data.term.id}
                onChange={(event) => pick({ term: event.target.value })}
              >
                {terms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
        </div>

        {choices.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load your classes">
            {choices.error.message}
          </Alert>
        ) : !choices.isPending && list.length === 0 ? (
          <Alert tone="info" title="No gradebooks yet">
            {whole
              ? "Gradebooks appear once subjects are assigned to classes."
              : "You aren’t assigned to teach any class this term. Ask an administrator to assign your subjects."}
          </Alert>
        ) : !classId || !subject ? (
          <p className="rounded-2xl border border-dashed border-line py-12 text-center font-sans text-body-sm text-muted">
            Choose a class and subject to open its gradebook.
          </p>
        ) : book.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : book.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t open this gradebook">
            {book.error.message}
          </Alert>
        ) : (
          <Sheet
            key={`${classId}:${subject}:${term}`}
            book={book.data}
            term={term}
            onMessage={setNotice}
          />
        )}
      </div>
    </ExamsFrame>
  );
}

/** Gradebook (06/07). */
export function GradebookPage() {
  return <GradebookView />;
}
