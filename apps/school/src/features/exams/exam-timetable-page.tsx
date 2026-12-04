"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { FilterChips } from "@repo/ui/filter-chips";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Plus, Printer, Send } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth, parseDay } from "@/lib/format";

import {
  useAssessments,
  useExamOptions,
  useExamTimetable,
  usePublishTimetable,
  type Paper,
} from "./api";
import {
  assessmentDates,
  columnsFor,
  defaultAssessment,
  groupLabel,
  rowsAt,
  venuesOf,
} from "./exams";
import { ExamsFrame } from "./exams-frame";
import { PaperDialog } from "./paper-dialog";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm";
const control = "flex flex-col gap-1";
const labelClass = "font-sans text-label text-muted";

/** "Tue 1 Dec". */
function examDay(value: string): string {
  const date = parseDay(value);
  return `${date.toLocaleDateString("en-GB", { weekday: "short" })} ${dayMonth(date)}`;
}

function Timetable() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const whole = account.role.data_scope === "all";
  const editor = whole && can("exams", "edit");
  const term = params.get("term") ?? "";
  const group = params.get("group") ?? "";
  const venue = params.get("venue") ?? "";
  const options = useExamOptions(term);
  const assessments = useAssessments({ term: term || undefined });
  const list = assessments.data?.results ?? [];
  const assessmentId = params.get("assessment") ?? defaultAssessment(list);
  const grid = useExamTimetable(assessmentId, group);
  const publish = usePublishTimetable();
  const [editing, setEditing] = useState<{ paper: Paper | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
        else query.delete(key);
      }
      const text = query.toString();
      setNotice(null);
      setProblem(null);
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router, setNotice, setProblem],
  );

  const data = grid.data;
  const groups = (options.data?.groups ?? []).filter((item) => item.levels.length > 0);
  const chips = [
    { value: "", label: "All levels" },
    ...groups.map((item) => ({ value: item.key, label: groupLabel(item.label) })),
  ];
  const columns = data ? columnsFor(data, group) : [];
  const venues = data ? venuesOf(data.papers) : [];
  const rows = data ? rowsAt(data.rows, venue) : [];
  const papers = new Map((data?.papers ?? []).map((paper) => [paper.id, paper]));
  const published = Boolean(data?.assessment.published_at);
  const start = data?.assessment.starts_on ?? options.data?.term.starts_on ?? "";

  function publishNow() {
    if (!data) return;
    setProblem(null);
    publish.mutate(data.assessment.id, {
      onSuccess: () =>
        setNotice(`${data.assessment.name} timetable is published to students and parents.`),
      onError: (failure) =>
        setProblem(
          failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR,
        ),
    });
  }

  return (
    <ExamsFrame
      tab="timetable"
      eyebrow="Academics / Exams & results"
      title="Exam timetable"
      description={
        data
          ? [data.assessment.name, assessmentDates(data.assessment, (day) => `${dayMonth(day)}`)]
              .filter((item) => item && item !== "—")
              .join(" · ")
          : undefined
      }
      actions={
        data && data.papers.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {published && (
              <Badge tone="success">{`Published ${dayMonth(data.assessment.published_at.slice(0, 10))}`}</Badge>
            )}
            <Button variant="outline" onClick={() => window.print()}>
              <Printer aria-hidden="true" /> Print
            </Button>
            {editor && !published && (
              <Button
                disabled={!data.clash_check_passed}
                loading={publish.isPending}
                loadingText="Publishing…"
                onClick={publishNow}
              >
                <Send aria-hidden="true" /> Publish to students & parents
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-5">
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}

        <div className="flex flex-wrap items-end gap-3 print:hidden">
          <div className={control}>
            <label htmlFor="exam-assessment" className={labelClass}>
              Exam
            </label>
            <NativeSelect
              id="exam-assessment"
              className="w-auto min-w-56"
              value={assessmentId}
              disabled={list.length === 0}
              onChange={(event) => change({ assessment: event.target.value, venue: "" })}
            >
              {list.length === 0 && <option value="">No assessments this term</option>}
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          {options.data && options.data.terms.length > 1 && (
            <div className={control}>
              <label htmlFor="exam-term" className={labelClass}>
                Term
              </label>
              <NativeSelect
                id="exam-term"
                className="w-auto min-w-40"
                value={term || options.data.term.id}
                onChange={(event) =>
                  change({ term: event.target.value, assessment: "", venue: "" })
                }
              >
                {options.data.terms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {venues.length > 0 && (
            <div className={control}>
              <label htmlFor="exam-venue" className={labelClass}>
                Venue
              </label>
              <NativeSelect
                id="exam-venue"
                className="w-auto min-w-40"
                value={venue}
                onChange={(event) => change({ venue: event.target.value })}
              >
                <option value="">Every venue</option>
                {venues.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {editor && assessmentId && (
            <Button
              variant="outline"
              className="ms-auto"
              disabled={!options.data}
              onClick={() => {
                setNotice(null);
                setEditing({ paper: null });
              }}
            >
              <Plus aria-hidden="true" /> Add paper
            </Button>
          )}
        </div>
        {groups.length > 1 && (
          <FilterChips
            label="Levels"
            chips={chips}
            value={group}
            onChange={(value) => change({ group: value })}
            className="print:hidden"
          />
        )}

        {assessments.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the assessments">
            {assessments.error.message}
          </Alert>
        ) : !assessmentId ? (
          assessments.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : (
            <p className="rounded-2xl border border-dashed border-line py-12 text-center font-sans text-body-sm text-muted">
              Create an exam under Assessments first, then add its papers here.
            </p>
          )
        ) : grid.isPending ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : grid.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the exam timetable">
            {grid.error.message}
          </Alert>
        ) : !data ? null : (
          <>
            {data.my_papers.length > 0 && (
              <section
                aria-labelledby="my-invigilation"
                className="rounded-2xl border border-line bg-surface-raised p-5"
              >
                <h2 id="my-invigilation" className="font-display text-title text-ink">
                  You invigilate
                </h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {data.my_papers.map((paper) => (
                    <li
                      key={paper.id}
                      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-sans text-body-sm text-ink"
                    >
                      <span className="font-bold">
                        {`${dayMonth(paper.date)}, ${paper.starts_at}–${paper.ends_at}`}
                      </span>
                      <span>
                        {`${paper.subject.name} (${paper.levels.map((level) => level.name).join(", ")})`}
                      </span>
                      {paper.venue && <span className="text-ink-soft">{paper.venue}</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 font-sans text-caption text-muted">
                  You’re reminded on the morning of each of these days.
                </p>
              </section>
            )}
            {data.papers.length > 0 &&
              (data.clash_check_passed ? (
                <Alert tone="success" className="print:hidden">
                  <strong>Clash check passed.</strong> No level or invigilator has two papers at the
                  same time.
                </Alert>
              ) : (
                <Alert
                  tone="danger"
                  title="Clashes to fix before publishing"
                  className="print:hidden"
                >
                  <ul className="mt-1 list-disc ps-5">
                    {data.clashes.map((clash) => (
                      <li key={clash}>{clash}</li>
                    ))}
                  </ul>
                </Alert>
              ))}
            {rows.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line py-12 text-center font-sans text-body-sm text-muted">
                {data.papers.length === 0
                  ? editor
                    ? "No papers yet. Add the first paper to start the timetable."
                    : "No papers yet."
                  : "No papers for these levels or this venue."}
              </p>
            ) : (
              <section
                aria-label="Exam timetable"
                className="rounded-2xl border border-line bg-surface-raised p-3 sm:p-5 print:border-0 print:p-0"
              >
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
                    <caption className="sr-only">{`${data.assessment.name} papers by date and level`}</caption>
                    <thead>
                      <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                        <th scope="col" className={th}>
                          Date
                        </th>
                        <th scope="col" className={th}>
                          Time
                        </th>
                        {columns.map((level) => (
                          <th key={level.id} scope="col" className={th}>
                            {level.name}
                          </th>
                        ))}
                        <th scope="col" className={th}>
                          Invigilators
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={`${row.date}:${row.starts_at}:${row.ends_at}`}
                          className="border-b border-line last:border-0"
                        >
                          <th scope="row" className={`${td} font-bold whitespace-nowrap text-ink`}>
                            {examDay(row.date)}
                          </th>
                          <td className={`${td} whitespace-nowrap text-ink-soft`}>
                            {`${row.starts_at} – ${row.ends_at}`}
                            {row.venues.length > 0 && (
                              <span className="block text-caption text-muted">
                                {row.venues.join(", ")}
                              </span>
                            )}
                          </td>
                          {columns.map((level) => {
                            const cell = row.papers[level.id];
                            const paper = cell ? papers.get(cell.id) : undefined;
                            return (
                              <td key={level.id} className={`${td} text-ink`}>
                                {!cell ? (
                                  <span className="text-muted">—</span>
                                ) : editor && paper ? (
                                  <button
                                    type="button"
                                    className="hover-tint -mx-2 rounded-md px-2 py-1 text-left underline-offset-2 hover:underline"
                                    onClick={() => {
                                      setNotice(null);
                                      setEditing({ paper });
                                    }}
                                  >
                                    {cell.subject}
                                    <span className="sr-only">{`, ${level.name}: change this paper`}</span>
                                  </button>
                                ) : (
                                  cell.subject
                                )}
                              </td>
                            );
                          })}
                          <td className={`${td} text-ink-soft`}>
                            {row.invigilators.join(", ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            {editor && published && (
              <p className="font-sans text-caption text-muted print:hidden">
                Students and parents see this timetable as it is now, so changes to papers show to
                them straight away.
              </p>
            )}
          </>
        )}
      </div>
      <PaperDialog
        target={editing}
        assessment={assessmentId}
        options={options.data}
        start={start}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        onDone={setNotice}
      />
    </ExamsFrame>
  );
}

/** Exam timetable (06/14). */
export function ExamTimetablePage() {
  return <Timetable />;
}
