"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Spinner } from "@repo/ui/spinner";
import { ArrowLeft, Check, Download, FileSpreadsheet, Upload, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { useClassOptions } from "@/features/students/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { count } from "@/lib/format";

import {
  useFixRows,
  useImport,
  useRunImport,
  useSetMapping,
  useUploadImport,
  type RowToFix,
  type StudentImport,
} from "./api";
import {
  columnBadge,
  fileProblem,
  fixHint,
  fixKind,
  IMPORT_STEPS,
  importAddress,
  importLabel,
  mappingWith,
  stepFor,
  takenBy,
  type ImportStep,
} from "./import-steps";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

function StepBar({ step }: { step: ImportStep }) {
  const at = IMPORT_STEPS.findIndex((item) => item.key === step);
  return (
    <ol aria-label="Import steps" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {IMPORT_STEPS.map((item, index) => {
        const done = index < at;
        const current = index === at;
        return (
          <li
            key={item.key}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-xl border px-4 font-sans text-body-sm font-bold",
              done && "border-success-soft bg-success-soft text-ink",
              current && "border-brand bg-brand text-brand-foreground",
              !done && !current && "border-line bg-surface-raised text-ink",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-caption",
                done && "bg-success text-white",
                current && "bg-accent text-accent-foreground",
                !done && !current && "bg-surface text-muted",
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <span>
              {item.label}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function UploadStep() {
  const router = useRouter();
  const upload = useUploadImport();
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function send(file: File | undefined) {
    if (!file) return;
    const found = fileProblem(file);
    setProblem(found);
    if (found) return;
    upload.mutate(file, {
      onSuccess: (job) => router.push(importAddress(job.id, "match")),
      onError: (failure) =>
        setProblem(
          failure instanceof ApiError
            ? (failure.fieldErrors.file?.[0] ?? failure.message) || FALLBACK_ERROR
            : FALLBACK_ERROR,
        ),
    });
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    send(event.dataTransfer.files[0]);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby="upload-heading" className={card}>
        <h2 id="upload-heading" className="font-display text-title text-ink">
          Upload your file
        </h2>
        <p className="mt-1 font-sans text-body-sm text-muted">
          One student per row, with a header row on top. Start from the template if you like.
        </p>
        {problem && (
          <Alert tone="danger" role="alert" className="mt-5">
            {problem}
          </Alert>
        )}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- a drop target only: the "Browse files" control inside does the same for keyboard, touch and screen readers */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={cn(
            "mt-5 flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-6 py-12 text-center",
            dragging ? "border-success bg-success-soft" : "border-field bg-surface",
          )}
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-raised text-success">
            {upload.isPending ? (
              <Spinner className="size-6" />
            ) : (
              <Upload aria-hidden="true" className="size-6" />
            )}
          </span>
          <div>
            <p className="font-sans text-body font-bold text-ink">
              {upload.isPending ? "Reading your file…" : "Drop an Excel or CSV file here"}
            </p>
            <p className="font-sans text-caption text-muted">
              .xlsx or .csv · up to 5 MB and 5,000 students
            </p>
          </div>
          <label
            htmlFor="import-file"
            className="hover-tint inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success"
          >
            Browse files
            <input
              id="import-file"
              type="file"
              accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              className="sr-only"
              disabled={upload.isPending}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                send(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        </div>
      </section>
      <aside aria-labelledby="tips-heading" className={card}>
        <h2 id="tips-heading" className="font-display text-title text-ink">
          Before you upload
        </h2>
        <ul className="mt-4 flex list-disc flex-col gap-2 ps-5 font-sans text-body-sm text-ink-soft">
          <li>Each student needs a name, date of birth, gender (M or F) and class.</li>
          <li>Dates are read day first: 12/03/2015 is 12 March.</li>
          <li>Classes must match a class in Academic setup, like “P5 A”.</li>
          <li>
            A guardian phone adds the guardian too. Siblings with the same phone share one guardian.
          </li>
          <li>Old Excel files (.xls) can’t be read: save them as .xlsx first.</li>
        </ul>
      </aside>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="font-sans text-caption text-muted">{label}</dt>
      <dd className="font-sans text-title font-bold text-ink">{count(value)}</dd>
    </div>
  );
}

function SummaryCard({ job }: { job: StudentImport }) {
  return (
    <section aria-labelledby="summary-heading" className={card}>
      <h2 id="summary-heading" className="font-display text-title text-ink">
        Summary
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <Figure label="Rows found" value={job.rows} />
        <Figure label="Ready" value={job.ready} />
        <Figure label="Need a fix" value={job.need_fix} />
        <Figure label="New guardians" value={job.new_guardians} />
      </dl>
    </section>
  );
}

function RowsToFixCard({ job, onReview }: { job: StudentImport; onReview: () => void }) {
  const shown = job.rows_to_fix.slice(0, 6);
  return (
    <section aria-labelledby="to-fix-heading" className={card}>
      <h2 id="to-fix-heading" className="font-display text-title text-ink">
        Rows to fix
      </h2>
      {shown.length === 0 ? (
        <p className="mt-3 font-sans text-body-sm text-muted">Every row is ready.</p>
      ) : (
        <>
          <table className="mt-3 w-full border-collapse text-left font-sans">
            <caption className="sr-only">Rows that need a fix</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                <th scope="col" className={th}>
                  Row
                </th>
                <th scope="col" className={th}>
                  Problem
                </th>
                <th scope="col" className={th}>
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.row} className="border-b border-line last:border-0">
                  <td className={`${td} text-ink-soft`}>{row.row}</td>
                  <td className={`${td} font-semibold`}>{row.problem}</td>
                  <td className={`${td} text-ink-soft`}>{row.value || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button variant="ghost" className="mt-2 text-success" onClick={onReview}>
            {job.need_fix > shown.length ? `Review all ${count(job.need_fix)}` : "Review & fix"}
          </Button>
        </>
      )}
    </section>
  );
}

function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-4 z-10 mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
      {children}
    </div>
  );
}

function RunButton({ job }: { job: StudentImport }) {
  const run = useRunImport(job.id);
  return (
    <>
      {run.isError && (
        <p role="alert" className="font-sans text-body-sm font-semibold text-danger sm:mr-auto">
          {run.error.message || FALLBACK_ERROR}
        </p>
      )}
      <Button
        disabled={job.ready === 0}
        loading={run.isPending}
        loadingText="Starting…"
        onClick={() => run.mutate()}
      >
        <Check aria-hidden="true" /> {importLabel(job.ready)}
      </Button>
    </>
  );
}

function MatchStep({ job }: { job: StudentImport }) {
  const router = useRouter();
  const mapping = useSetMapping(job.id);
  const [problem, setProblem] = useState<string | null>(null);

  function choose(index: number, field: string) {
    const other = takenBy(job, index, field);
    if (other) {
      const label = job.fields.find((item) => item.key === field)?.label ?? field;
      setProblem(`“${other}” already imports as ${label}. Change that column first.`);
      return;
    }
    setProblem(null);
    mapping.mutate(mappingWith(job, index, field), {
      onError: (failure) => setProblem(failure.message || FALLBACK_ERROR),
    });
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="match-heading" className={card}>
          <h2 id="match-heading" className="font-display text-title text-ink">
            Match your columns
          </h2>
          <p className="mt-1 font-sans text-body-sm text-muted">
            We guessed most of them. Check the ones marked in gold.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-accent-line bg-accent-soft px-4 py-3">
            <FileSpreadsheet aria-hidden="true" className="size-6 text-success" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-body-sm font-bold text-ink">{job.filename}</p>
              <p className="font-sans text-caption text-muted">
                {job.rows === 1 ? "1 row" : `${count(job.rows)} rows`}
              </p>
            </div>
            <Button
              variant="ghost"
              className="text-success"
              onClick={() => router.push("/students/import")}
            >
              Replace
            </Button>
          </div>
          {job.missing_columns.length > 0 && (
            <Alert tone="warning" className="mt-4">
              {`Every student needs: ${job.missing_columns.join(", ")}. Choose the column that holds it.`}
            </Alert>
          )}
          {problem && (
            <Alert tone="danger" role="alert" className="mt-4">
              {problem}
            </Alert>
          )}
          <div className="relative -mx-3 mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
              <caption className="sr-only">Columns in your file and what each imports as</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  <th scope="col" className={th}>
                    Column in your file
                  </th>
                  <th scope="col" className={th}>
                    Example
                  </th>
                  <th scope="col" className={th}>
                    Import as
                  </th>
                  <th scope="col" className={th}>
                    <span className="sr-only">Status</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {job.columns.map((column) => {
                  const badge = columnBadge(column);
                  const name = column.header || `Column ${column.index + 1}`;
                  return (
                    <tr key={column.index} className="border-b border-line last:border-0">
                      <th scope="row" className={`${td} font-semibold`}>
                        {name}
                      </th>
                      <td className={`${td} text-ink-soft`}>{column.example || "—"}</td>
                      <td className={td}>
                        <label htmlFor={`column-${column.index}`} className="sr-only">
                          {`Import “${name}” as`}
                        </label>
                        <NativeSelect
                          id={`column-${column.index}`}
                          value={column.field}
                          disabled={mapping.isPending}
                          onChange={(event) => choose(column.index, event.target.value)}
                        >
                          {job.fields.map((field) => (
                            <option key={field.key} value={field.key}>
                              {field.label}
                            </option>
                          ))}
                        </NativeSelect>
                      </td>
                      <td className={td}>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <div className="flex flex-col gap-6">
          <SummaryCard job={job} />
          <RowsToFixCard job={job} onReview={() => router.push(importAddress(job.id, "review"))} />
        </div>
      </div>
      <ActionBar>
        <Button
          variant="ghost"
          className="text-success sm:mr-auto"
          onClick={() => router.push("/students/import")}
        >
          <ArrowLeft aria-hidden="true" /> Back
        </Button>
        {job.need_fix > 0 ? (
          <>
            <Button variant="outline" onClick={() => router.push(importAddress(job.id, "review"))}>
              {`Review ${job.need_fix === 1 ? "1 row" : `${count(job.need_fix)} rows`}`}
            </Button>
            <RunButton job={job} />
          </>
        ) : (
          <RunButton job={job} />
        )}
      </ActionBar>
    </>
  );
}

function FixRow({
  job,
  row,
  classNames,
}: {
  job: StudentImport;
  row: RowToFix;
  classNames: string[];
}) {
  const fix = useFixRows(job.id);
  const kind = fixKind(row);
  const [value, setValue] = useState(
    kind === "class" && !classNames.includes(row.value) ? "" : row.value,
  );
  const column = row.columns[0];
  const hint = fixHint(row);
  const id = `fix-${row.row}`;
  const label = `New value for row ${row.row}`;

  const control =
    kind === "class" ? (
      <NativeSelect id={id} value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">Choose a class</option>
        {classNames.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </NativeSelect>
    ) : kind === "gender" ? (
      <NativeSelect id={id} value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">Choose</option>
        <option value="F">F</option>
        <option value="M">M</option>
      </NativeSelect>
    ) : (
      <Input
        id={id}
        value={value}
        placeholder={kind === "date" ? "DD/MM/YYYY" : undefined}
        autoComplete="off"
        onChange={(event) => setValue(event.target.value)}
      />
    );

  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 last:border-0 md:flex-row md:items-start">
      <div className="min-w-0 md:w-64">
        <p className="font-sans text-caption text-muted">{`Row ${row.row}`}</p>
        <p className="font-sans text-body-sm font-bold text-ink">{row.problems.join(" · ")}</p>
        <p className="font-sans text-body-sm text-ink-soft">
          {row.value ? `In the file: ${row.value}` : "Empty in the file"}
        </p>
        {hint && <p className="mt-1 font-sans text-caption text-muted">{hint}</p>}
      </div>
      <form
        className="flex flex-1 flex-wrap items-start gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (column === undefined || !value.trim()) return;
          fix.mutate({ fixes: [{ row: row.row, column, value: value.trim() }] });
        }}
      >
        {kind !== "skip" && column !== undefined && (
          <div className="min-w-48 flex-1">
            <label htmlFor={id} className="sr-only">
              {label}
            </label>
            {control}
          </div>
        )}
        {kind !== "skip" && (
          <Button
            type="submit"
            variant="outline"
            loading={fix.isPending}
            loadingText="Saving…"
            disabled={!value.trim()}
          >
            Save fix
          </Button>
        )}
        <Button
          variant="ghost"
          className="text-danger"
          disabled={fix.isPending}
          onClick={() => fix.mutate({ skip_rows: [row.row] })}
        >
          Skip row
        </Button>
        {fix.isError && (
          <p role="alert" className="basis-full font-sans text-caption font-semibold text-danger">
            {fix.error.message || FALLBACK_ERROR}
          </p>
        )}
      </form>
    </li>
  );
}

function ReviewStep({ job }: { job: StudentImport }) {
  const router = useRouter();
  const classes = useClassOptions();
  const classNames = (classes.data ?? []).map((item) => item.name);

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="review-heading" className={card}>
          <h2 id="review-heading" className="font-display text-title text-ink">
            Review & fix
          </h2>
          <p className="mt-1 font-sans text-body-sm text-muted">
            Fixes change the uploaded copy, not your file. Rows still needing a fix are left out of
            the import.
          </p>
          {job.rows_to_fix.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2 py-8 text-center">
              <Check aria-hidden="true" className="size-8 text-success" />
              <p className="font-sans text-body font-bold text-ink">Every row is ready.</p>
            </div>
          ) : (
            <ul className="mt-2">
              {job.rows_to_fix.map((row) => (
                <FixRow
                  key={`${row.row}:${row.problem}:${row.value}`}
                  job={job}
                  row={row}
                  classNames={classNames}
                />
              ))}
            </ul>
          )}
        </section>
        <div className="flex flex-col gap-6">
          <SummaryCard job={job} />
        </div>
      </div>
      <ActionBar>
        <Button
          variant="ghost"
          className="text-success sm:mr-auto"
          onClick={() => router.push(importAddress(job.id, "match"))}
        >
          <ArrowLeft aria-hidden="true" /> Back to columns
        </Button>
        <RunButton job={job} />
      </ActionBar>
    </>
  );
}

function ResultStep({ job }: { job: StudentImport }) {
  if (job.status === "importing") {
    return (
      <section className={cn(card, "flex flex-col items-center gap-4 py-14 text-center")}>
        <Spinner className="size-8 text-success" />
        <div role="status">
          <p className="font-display text-title text-ink">{`Importing ${count(job.ready)} students…`}</p>
          <p className="mt-1 font-sans text-body-sm text-muted">
            This can take a minute or two. You can leave this page: the import carries on.
          </p>
        </div>
      </section>
    );
  }
  const result = job.result ?? {};
  if (job.status === "failed") {
    return (
      <div className="flex flex-col gap-6">
        <Alert tone="danger" role="alert" title="The import stopped">
          {result.error || FALLBACK_ERROR}
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/students">
              <Users aria-hidden="true" /> View students
            </Link>
          </Button>
          <Button asChild>
            <Link href="/students/import">Upload the file again</Link>
          </Button>
        </div>
      </div>
    );
  }
  const imported = result.imported ?? 0;
  const skipped = result.skipped ?? [];
  return (
    <div className="flex flex-col gap-6">
      <div role="status">
        <Alert
          tone={skipped.length > 0 ? "warning" : "success"}
          title={imported === 1 ? "1 student imported" : `${count(imported)} students imported`}
        >
          {skipped.length > 0
            ? `${count(skipped.length)} ${skipped.length === 1 ? "row was" : "rows were"} left out. They’re listed below; add them by hand or fix the file and import those rows again.`
            : "They’re enrolled in their classes for this year, with their guardians."}
        </Alert>
      </div>
      {skipped.length > 0 && (
        <section aria-labelledby="skipped-heading" className={card}>
          <h2 id="skipped-heading" className="font-display text-title text-ink">
            Left out
          </h2>
          <table className="mt-3 w-full border-collapse text-left font-sans">
            <caption className="sr-only">Rows that weren’t imported</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                <th scope="col" className={th}>
                  Row
                </th>
                <th scope="col" className={th}>
                  Reason
                </th>
              </tr>
            </thead>
            <tbody>
              {skipped.map((item) => (
                <tr key={item.row} className="border-b border-line last:border-0">
                  <td className={`${td} text-ink-soft`}>{item.row}</td>
                  <td className={td}>{item.problem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/students">
            <Users aria-hidden="true" /> View students
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/students/import">Import another file</Link>
        </Button>
      </div>
    </div>
  );
}

function ImportFlow() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const job = useImport(id);
  const step = id ? stepFor(job.data, params.get("step")) : "upload";

  let body: ReactNode;
  if (!id) {
    body = <UploadStep />;
  } else if (job.isPending) {
    body = <Skeleton className="h-96 rounded-2xl" />;
  } else if (job.isError) {
    body = (
      <Alert tone="danger" role="alert" title="We couldn’t open this import">
        <span className="flex flex-col items-start gap-3">
          {job.error.message || FALLBACK_ERROR}
          <Link href="/students/import" className="font-bold underline">
            Upload the file again
          </Link>
        </span>
      </Alert>
    );
  } else if (step === "import") {
    body = <ResultStep job={job.data} />;
  } else if (step === "review") {
    body = <ReviewStep job={job.data} />;
  } else {
    body = <MatchStep job={job.data} />;
  }

  return (
    <>
      <StepBar step={step} />
      {body}
    </>
  );
}

function TemplateButton() {
  const { can } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!can("students", "create")) return null;
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        loading={busy}
        loadingText="Preparing…"
        onClick={() => {
          setBusy(true);
          setProblem(null);
          downloadFile("v1/students/import/template/", undefined, "students-template.csv")
            .catch((failure: unknown) =>
              setProblem(
                failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR,
              ),
            )
            .finally(() => setBusy(false));
        }}
      >
        <Download aria-hidden="true" /> Download template
      </Button>
      {problem && (
        <p role="alert" className="font-sans text-caption font-semibold text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Import students from Excel or CSV (05/07). */
export function ImportPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Students / Import"
        title="Import students"
        description="Bring students and guardians from Excel or CSV"
        actions={<TemplateButton />}
      />
      <RequiresAccess module="students" action="create">
        <ImportFlow />
      </RequiresAccess>
    </>
  );
}
