"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CalendarDays,
  CreditCard,
  Download,
  FileText,
  Printer,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState, type ComponentType } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";

import { useCatalogue, type Report } from "./api";
import { useReportOptions } from "./report-options";
import {
  downloadQuery,
  downloadValuesFrom,
  fileName,
  filterCatalogue,
  type DownloadValues,
} from "./reports";

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  enrolment: Users,
  admissions_leavers: Users,
  class_lists: FileText,
  class_performance: BarChart3,
  subject_analysis: BarChart3,
  broadsheet: FileText,
  attendance_summary: CalendarDays,
  chronic_absence: AlertTriangle,
  fee_collection: CreditCard,
  defaulters: CreditCard,
  cash_book: FileText,
};

const ACCEPT: Record<string, string> = {
  csv: "text/csv, application/json",
  pdf: "application/pdf, application/json",
};

function DownloadForm({ report, onClose }: { report: Report; onClose: () => void }) {
  const options = useReportOptions();
  const [values, setValues] = useState<DownloadValues>(() => downloadValuesFrom(report, ""));
  const [busy, setBusy] = useState<"download" | "print" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [classError, setClassError] = useState<string | undefined>();
  const set = (next: Partial<DownloadValues>) => setValues((current) => ({ ...current, ...next }));
  const term = values.term || options.current;
  const takesClass = report.params.includes("class") || report.needs_class;

  async function go(kind: "download" | "print") {
    if (report.needs_class && !values.class) {
      setClassError("Choose a class.");
      return;
    }
    setBusy(kind);
    setProblem(null);
    const query = downloadQuery(report, { ...values, term });
    try {
      if (kind === "print") await openFile(`v1/reports/${report.key}/`, query, ACCEPT.pdf ?? "");
      else
        await downloadFile(
          `v1/reports/${report.key}/`,
          query,
          fileName(report, values.output),
          ACCEPT[values.output],
        );
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <DialogBody>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        {report.params.includes("term") && options.terms.length > 0 && (
          <Field id="report-term" label="Term">
            {(props) => (
              <NativeSelect
                {...props}
                value={term}
                onChange={(event) => set({ term: event.target.value })}
              >
                {options.terms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        )}
        {report.params.includes("period") && (
          <FieldSet legend="Period">
            <div className="flex flex-wrap gap-x-6">
              {(
                [
                  ["term", "The term"],
                  ["year", "The whole year"],
                ] as const
              ).map(([period, label]) => (
                <label
                  key={period}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
                >
                  <input
                    type="radio"
                    name="report-period"
                    className="size-5 accent-success"
                    checked={values.period === period}
                    onChange={() => set({ period })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </FieldSet>
        )}
        {takesClass && (
          <Field
            id="report-class"
            label="Class"
            required={report.needs_class}
            optional={!report.needs_class}
            error={classError}
          >
            {(props) => (
              <NativeSelect
                {...props}
                value={values.class}
                onChange={(event) => {
                  setClassError(undefined);
                  set({ class: event.target.value });
                }}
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
        {report.formats.length > 1 && (
          <FieldSet legend="File">
            <div className="flex flex-wrap gap-x-6">
              {report.formats.map((format) => (
                <label
                  key={format}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
                >
                  <input
                    type="radio"
                    name="report-output"
                    className="size-5 accent-success"
                    checked={values.output === format}
                    onChange={() => set({ output: format })}
                  />
                  {format === "pdf" ? "PDF (to print)" : "CSV (Excel)"}
                </label>
              ))}
            </div>
          </FieldSet>
        )}
        <p className="font-sans text-caption text-muted">
          The report follows what your role can see.
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </DialogClose>
        {values.output === "pdf" && (
          <Button
            variant="outline"
            loading={busy === "print"}
            loadingText="Opening…"
            onClick={() => void go("print")}
          >
            <Printer aria-hidden="true" /> Print
          </Button>
        )}
        <Button
          loading={busy === "download"}
          loadingText="Downloading…"
          onClick={() => void go("download")}
        >
          <Download aria-hidden="true" /> Download
        </Button>
      </DialogFooter>
    </>
  );
}

/** Reports & analytics (04/06): the reports this role may download, in sections. */
export function ReportsPage() {
  const catalogue = useCatalogue();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Report | null>(null);
  const sections = filterCatalogue(catalogue.data?.sections ?? [], q);

  return (
    <>
      <PageHeader
        title="Reports & analytics"
        description="Download or print any report. Reports follow your role’s permissions."
        actions={
          <Button asChild variant="outline">
            <Link href="/reports/scheduled">
              <CalendarClock aria-hidden="true" /> Scheduled reports
            </Link>
          </Button>
        }
      />
      <div className="flex flex-col gap-8">
        <div className="relative w-full sm:max-w-md">
          <label htmlFor="report-search" className="sr-only">
            Search reports
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="report-search"
            type="search"
            className="ps-11"
            placeholder="Search reports"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        {catalogue.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : catalogue.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the reports">
            {catalogue.error.message}
          </Alert>
        ) : catalogue.data.sections.length === 0 ? (
          <Alert tone="info" title="No reports for your role">
            Reports need a module’s export permission. Ask an administrator if you need one.
          </Alert>
        ) : sections.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">No report matches.</p>
        ) : (
          sections.map((section) => (
            <section
              key={section.key}
              aria-labelledby={`section-${section.key}`}
              className="flex flex-col gap-4"
            >
              <h2
                id={`section-${section.key}`}
                className="flex items-center gap-3 font-display text-title text-ink"
              >
                {section.label}
                {section.module && (
                  <Badge tone="accent">{`${section.module.charAt(0).toUpperCase()}${section.module.slice(1)} module`}</Badge>
                )}
              </h2>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {section.reports.map((report) => {
                  const Icon = ICONS[report.key] ?? FileText;
                  return (
                    <li key={report.key}>
                      <button
                        type="button"
                        className="hover-tint flex h-full w-full items-start gap-4 rounded-2xl border border-line bg-surface-raised p-5 text-left font-sans"
                        onClick={() => setOpen(report)}
                      >
                        <span
                          aria-hidden="true"
                          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-sunken text-success"
                        >
                          <Icon className="size-5" />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-body font-bold text-ink">{report.title}</span>
                          <span className="text-body-sm text-ink-soft">{report.description}</span>
                          <span className="mt-1 text-caption text-muted">
                            {report.formats.map((format) => format.toUpperCase()).join(" · ")}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent title={open?.title ?? "Report"} description={open?.description}>
          {open && <DownloadForm key={open.key} report={open} onClose={() => setOpen(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
