"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Spinner } from "@repo/ui/spinner";
import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { StudentPicker, type PickedStudent } from "@/features/guardians/student-picker";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import {
  useMarks,
  usePromotionPreview,
  usePromotionRun,
  useSetMark,
  useStartPromotion,
  useUndoPromotion,
  useYears,
  type PromotionCounts,
  type PromotionPreview,
} from "./api";
import {
  GRADUATE,
  isIncluded,
  MARK_OUTCOMES,
  MARK_TONE,
  passMark,
  planProblems,
  planSummary,
  promoteLabel,
  promotionFiltersFrom,
  promotionInput,
  promotionSearch,
  previewQuery,
  targetOf,
  type PlanChoices,
  type PromotionFilters,
} from "./promotion-plan";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";
const box = "size-5 cursor-pointer accent-success";

function Counts({ counts }: { counts: PromotionCounts }) {
  const figures = [
    { label: "Promoted", value: counts.promoted },
    { label: "Repeating", value: counts.repeating },
    { label: "Graduating", value: counts.graduating },
    { label: "Leaving", value: counts.leaving },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4">
      {figures.map((figure) => (
        <div key={figure.label}>
          <dt className="font-sans text-caption text-muted">{figure.label}</dt>
          <dd className="font-sans text-title font-bold text-ink">{count(figure.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function YearPickers({
  preview,
  onChange,
}: {
  preview: PromotionPreview;
  onChange: (next: Partial<PromotionFilters>) => void;
}) {
  const { can } = useSession();
  const years = useYears(can("academic_setup"));
  const yearList = years.data;
  if (!yearList) {
    return (
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="font-sans text-label text-ink-soft">From year</dt>
          <dd className="font-sans text-body font-bold text-ink">{preview.from_year.name}</dd>
        </div>
        <div>
          <dt className="font-sans text-label text-ink-soft">To year</dt>
          <dd className="font-sans text-body font-bold text-ink">
            {preview.to_year?.name ?? "Not set up yet"}
          </dd>
        </div>
      </dl>
    );
  }
  const from = yearList.find((year) => year.id === preview.from_year.id);
  const later = yearList.filter(
    (year) =>
      from !== undefined &&
      year.starts_on > from.starts_on &&
      (year.status === "draft" || year.status === "current"),
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id="promotion-from" label="From year">
        {(control) => (
          <NativeSelect
            {...control}
            value={preview.from_year.id}
            onChange={(event) => onChange({ from: event.target.value, to: "" })}
          >
            {yearList.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field id="promotion-to" label="To year">
        {(control) => (
          <NativeSelect
            {...control}
            value={preview.to_year?.id ?? ""}
            onChange={(event) => onChange({ to: event.target.value })}
          >
            {!preview.to_year && <option value="">Not set up yet</option>}
            {later.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
    </div>
  );
}

function MarksCard({ year }: { year: string }) {
  const marks = useMarks(year);
  const setMark = useSetMark();
  const [student, setStudent] = useState<PickedStudent[]>([]);
  const [outcome, setOutcome] = useState("repeat");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();
  const marked = marks.data ?? [];

  function save() {
    const chosen = student[0];
    if (!chosen) {
      setError("Choose a student.");
      return;
    }
    setError(undefined);
    setMark.mutate(
      { student: chosen.id, year, outcome, note: note.trim() },
      {
        onSuccess: () => {
          setStudent([]);
          setNote("");
        },
      },
    );
  }

  return (
    <section aria-labelledby="marks-heading" className={card}>
      <h2 id="marks-heading" className="font-display text-title text-ink">
        Marked students
      </h2>
      <p className="mt-1 font-sans text-body-sm text-muted">
        Marks win over the rule: a student marked to repeat stays in their level, one marked as
        leaving is withdrawn.
      </p>
      {setMark.isError && (
        <Alert tone="danger" role="alert" className="mt-4">
          {setMark.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
        <StudentPicker
          idPrefix="mark-student"
          label="Student"
          picked={student}
          exclude={marked.map((mark) => mark.student.id)}
          single
          error={error}
          onChange={(picked) => {
            setStudent(picked);
            if (picked.length > 0) setError(undefined);
          }}
        />
        <Field id="mark-outcome" label="Mark as">
          {(control) => (
            <NativeSelect
              {...control}
              value={outcome}
              onChange={(event) => setOutcome(event.target.value)}
            >
              {MARK_OUTCOMES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="mark-note" label="Note" optional className="md:col-span-2">
          {(control) => (
            <Input
              {...control}
              maxLength={200}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
      </div>
      <Button
        className="mt-4"
        variant="outline"
        loading={setMark.isPending}
        loadingText="Saving…"
        onClick={save}
      >
        Save mark
      </Button>

      {marks.isPending ? (
        <Skeleton className="mt-5 h-20 rounded-lg" />
      ) : marked.length === 0 ? (
        <p className="mt-5 font-sans text-body-sm text-muted">Nobody is marked yet.</p>
      ) : (
        <ul className="mt-5 flex flex-col divide-y divide-line rounded-xl border border-line">
          {marked.map((mark) => (
            <li key={mark.student.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/students/${mark.student.id}`}
                  className="font-sans text-body-sm font-semibold text-ink hover:underline"
                >
                  {mark.student.full_name}
                </Link>
                <p className="font-sans text-caption text-muted">
                  {[mark.student.admission_number, mark.note].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Badge tone={MARK_TONE[mark.outcome] ?? "neutral"}>
                {mark.outcome_label || mark.outcome}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="text-danger"
                disabled={setMark.isPending}
                onClick={() => setMark.mutate({ student: mark.student.id, year, outcome: null })}
              >
                <span aria-hidden="true">Clear</span>
                <span className="sr-only">{`Clear the mark for ${mark.student.full_name}`}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ConfirmDialog({
  open,
  preview,
  summary,
  notify,
  busy,
  problem,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  preview: PromotionPreview;
  summary: PromotionCounts;
  notify: boolean;
  busy: boolean;
  problem: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const to = preview.to_year?.name ?? "";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`Promote ${preview.from_year.name} into ${to}?`}
        description="Students move to their new classes in the background. It takes a minute or two."
      >
        <DialogBody>
          {problem && (
            <Alert tone="danger" role="alert">
              {problem}
            </Alert>
          )}
          <Counts counts={summary} />
          <ul className="flex list-disc flex-col gap-1 ps-5 font-sans text-body-sm text-ink-soft">
            {notify && <li>Guardians of promoted and graduating students get an SMS.</li>}
            <li>{`You can undo it until ${to} has attendance or results.`}</li>
          </ul>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button loading={busy} loadingText="Starting…" onClick={onConfirm}>
            <ArrowRight aria-hidden="true" /> {promoteLabel(summary)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PlanView({
  preview,
  filters,
  onChange,
  onStarted,
}: {
  preview: PromotionPreview;
  filters: PromotionFilters;
  onChange: (next: Partial<PromotionFilters>) => void;
  onStarted: (id: string) => void;
}) {
  const start = useStartPromotion();
  const [choices, setChoices] = useState<PlanChoices>({ targets: {}, excluded: [] });
  const [keepTeachers, setKeepTeachers] = useState(false);
  const [notify, setNotify] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const applyPass = useCallback((pass: string) => onChange({ pass }), [onChange]);
  const [pass, setPass] = useSearchBox(filters.pass, applyPass);

  const rows = preview.classes;
  const summary = planSummary(rows, choices);
  const problems = planProblems(rows, choices);
  if (filters.rule === "by_results" && passMark(pass) === null)
    problems.unshift("Give a pass mark from 0 to 100.");
  if (!preview.to_year) problems.unshift("There’s no next academic year yet.");
  const allIncluded = rows.length > 0 && rows.every((row) => isIncluded(row, choices));
  const passError = filters.rule === "by_results" && pass.trim() !== "" && passMark(pass) === null;

  function include(classId: string, on: boolean) {
    setChoices((current) => ({
      ...current,
      excluded: on
        ? current.excluded.filter((id) => id !== classId)
        : [...current.excluded, classId],
    }));
  }

  function startPromotion() {
    start.mutate(
      promotionInput(preview, choices, {
        rule: filters.rule,
        pass,
        keepClassTeachers: keepTeachers,
        notifyGuardians: notify,
      }),
      {
        onSuccess: (run) => {
          setConfirming(false);
          onStarted(run.id);
        },
      },
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <section aria-labelledby="plan-heading" className={card}>
          <h2 id="plan-heading" className="font-display text-title text-ink">
            Class by class
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <YearPickers preview={preview} onChange={onChange} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="promotion-rule" label="Rule">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={filters.rule}
                    onChange={(event) => onChange({ rule: event.target.value })}
                  >
                    {Object.entries(preview.rules).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              {filters.rule === "by_results" && (
                <Field
                  id="promotion-pass"
                  label="Pass mark (average, out of 100)"
                  required
                  error={passError ? "Give a number from 0 to 100." : undefined}
                  hint="Students below it repeat, unless marked otherwise."
                >
                  {(control) => (
                    <Input
                      {...control}
                      inputMode="decimal"
                      value={pass}
                      onChange={(event) => setPass(event.target.value)}
                    />
                  )}
                </Field>
              )}
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="mt-6 font-sans text-body-sm text-muted">{`No classes have students in ${preview.from_year.name}.`}</p>
          ) : (
            <div className="relative -mx-3 mt-6 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left font-sans">
                <caption className="sr-only">Where each class moves</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    <th scope="col" className={`${th} w-12`}>
                      <input
                        type="checkbox"
                        className={box}
                        aria-label="Promote every class"
                        checked={allIncluded}
                        onChange={(event) =>
                          setChoices((current) => ({
                            ...current,
                            excluded: event.target.checked ? [] : rows.map((row) => row.class.id),
                          }))
                        }
                      />
                    </th>
                    {["Class now", "Students", "Promote to", "Repeating", "Leaving"].map((name) => (
                      <th key={name} scope="col" className={th}>
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const included = isIncluded(row, choices);
                    const target = targetOf(row, choices);
                    return (
                      <tr key={row.class.id} className="border-b border-line last:border-0">
                        <td className={td}>
                          <input
                            type="checkbox"
                            className={box}
                            aria-label={`Promote ${row.class.name}`}
                            checked={included}
                            onChange={(event) => include(row.class.id, event.target.checked)}
                          />
                        </td>
                        <th scope="row" className={`${td} font-semibold`}>
                          {row.class.name}
                        </th>
                        <td className={td}>{count(row.students)}</td>
                        <td className={td}>
                          <label htmlFor={`target-${row.class.id}`} className="sr-only">
                            {`${row.class.name} moves to`}
                          </label>
                          <NativeSelect
                            id={`target-${row.class.id}`}
                            value={target}
                            disabled={!included}
                            aria-invalid={included && !target ? true : undefined}
                            onChange={(event) =>
                              setChoices((current) => ({
                                ...current,
                                targets: { ...current.targets, [row.class.id]: event.target.value },
                              }))
                            }
                          >
                            {!target && <option value="">Choose a class</option>}
                            {preview.class_options.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.name}
                              </option>
                            ))}
                            <option value={GRADUATE}>Graduate (alumni)</option>
                          </NativeSelect>
                        </td>
                        <td className={td}>{count(row.repeating)}</td>
                        <td className={td}>{count(row.leaving)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <MarksCard year={preview.from_year.id} />
      </div>

      <aside
        aria-labelledby="promotion-summary"
        className={`${card} flex flex-col gap-5 self-start`}
      >
        <h2 id="promotion-summary" className="font-display text-title text-ink">
          Summary
        </h2>
        <Counts counts={summary} />
        <div className="flex flex-col gap-3">
          <Checkbox
            checked={keepTeachers}
            onChange={(event) => setKeepTeachers(event.target.checked)}
            label="Keep class teachers with their class"
          />
          <Checkbox
            checked={notify}
            onChange={(event) => setNotify(event.target.checked)}
            label="Notify guardians by SMS"
            description="Promoted and graduating students’ guardians. Repeating students’ don’t get one."
          />
        </div>
        {showProblems && problems.length > 0 && (
          <Alert tone="danger" role="alert">
            <ul className="flex flex-col gap-1">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </Alert>
        )}
        <Button
          disabled={!preview.ready}
          onClick={() => {
            setShowProblems(true);
            if (problems.length === 0) {
              start.reset();
              setConfirming(true);
            }
          }}
        >
          <ArrowRight aria-hidden="true" /> {promoteLabel(summary)}
        </Button>
        {!preview.ready && preview.not_ready_because && (
          <p className="font-sans text-caption text-muted">{preview.not_ready_because}</p>
        )}
      </aside>

      <ConfirmDialog
        open={confirming}
        preview={preview}
        summary={summary}
        notify={notify}
        busy={start.isPending}
        problem={start.isError ? start.error.message || FALLBACK_ERROR : null}
        onOpenChange={setConfirming}
        onConfirm={startPromotion}
      />
    </div>
  );
}

function RunPanel({ id, onDismiss }: { id: string; onDismiss: () => void }) {
  const run = usePromotionRun(id);
  const undo = useUndoPromotion();
  const [undoing, setUndoing] = useState(false);

  if (run.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (run.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the promotion">
        {run.error.message}
      </Alert>
    );
  }
  const data = run.data;
  const counts: PromotionCounts = {
    promoted: data.counts?.promoted ?? 0,
    repeating: data.counts?.repeating ?? 0,
    graduating: data.counts?.graduating ?? 0,
    leaving: data.counts?.leaving ?? 0,
    total: data.counts?.total ?? 0,
  };

  if (data.status === "running") {
    return (
      <section className={`${card} flex flex-col items-center gap-4 py-14 text-center`}>
        <Spinner className="size-8 text-success" />
        <div role="status">
          <p className="font-display text-title text-ink">{`Promoting ${data.from_year} into ${data.to_year}…`}</p>
          <p className="mt-1 font-sans text-body-sm text-muted">
            You can leave this page: it carries on.
          </p>
        </div>
      </section>
    );
  }
  if (data.status === "failed" || data.status === "undone") {
    return (
      <div className="flex flex-col items-start gap-4">
        <Alert
          tone={data.status === "failed" ? "danger" : "info"}
          role={data.status === "failed" ? "alert" : "status"}
          title={data.status === "failed" ? "The promotion stopped" : "The promotion was undone"}
        >
          {data.status === "failed"
            ? data.error || "Nothing was changed. Check the plan and try again."
            : `Students are back in their ${data.from_year} classes.`}
        </Alert>
        <Button variant="outline" onClick={onDismiss}>
          Back to the plan
        </Button>
      </div>
    );
  }
  return (
    <section aria-labelledby="done-heading" className={`${card} flex flex-col gap-5`}>
      <div role="status">
        <Alert tone="success" title={`${data.from_year} is promoted into ${data.to_year}`}>
          {data.finished_at ? "Students are in their new classes." : null}
        </Alert>
      </div>
      <h2 id="done-heading" className="sr-only">
        What changed
      </h2>
      <Counts counts={counts} />
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href="/students">View students</Link>
        </Button>
        {data.can_undo ? (
          <Button variant="ghost" className="text-danger" onClick={() => setUndoing(true)}>
            <RotateCcw aria-hidden="true" /> Undo the promotion
          </Button>
        ) : (
          data.undo_blocked_because && (
            <p className="font-sans text-caption text-muted">{data.undo_blocked_because}</p>
          )
        )}
      </div>
      <Dialog open={undoing} onOpenChange={setUndoing}>
        <DialogContent
          title="Undo the promotion?"
          description={`Students go back to their ${data.from_year} classes, and graduates and leavers become active again.`}
        >
          <DialogBody>
            {undo.isError && (
              <Alert tone="danger" role="alert">
                {undo.error.message || FALLBACK_ERROR}
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={undo.isPending}
              loadingText="Undoing…"
              onClick={() =>
                undo.mutate(data.id, {
                  onSuccess: () => {
                    setUndoing(false);
                    void run.refetch();
                  },
                })
              }
            >
              Undo the promotion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function PromotionFlow() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = promotionFiltersFrom(params);
  const preview = usePromotionPreview(previewQuery(filters));
  // A run started here, until it's dismissed; otherwise the year's running or finished one.
  const [started, setStarted] = useState<string | null>(null);

  const change = useCallback(
    (next: Partial<PromotionFilters>) => {
      router.replace(
        `${pathname}${promotionSearch({ ...promotionFiltersFrom(params), ...next })}`,
        {
          scroll: false,
        },
      );
    },
    [params, pathname, router],
  );

  if (preview.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (preview.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the promotion">
        {preview.error.message}
      </Alert>
    );
  }
  const data = preview.data;
  const runId = started ?? data.run?.id ?? "";

  return (
    <div className="flex flex-col gap-6">
      {!data.ready && data.not_ready_because && (
        <Alert tone="info">
          {`${data.not_ready_because} You can plan it now and mark students who repeat or leave.`}
        </Alert>
      )}
      {data.ready && !data.to_year && (
        <Alert tone="warning" title="There’s no next academic year yet">
          It’s made when you close the year’s last term, or in Academic setup.
        </Alert>
      )}
      {runId ? (
        <RunPanel key={runId} id={runId} onDismiss={() => setStarted("")} />
      ) : (
        <PlanView
          key={data.from_year.id}
          preview={data}
          filters={filters}
          onChange={change}
          onStarted={setStarted}
        />
      )}
    </div>
  );
}

function WholeSchoolOnly({ children }: { children: ReactNode }) {
  const { account } = useSession();
  if (account.role.data_scope !== "all") {
    return (
      <Alert tone="warning" title="Only staff who see the whole school can promote students">
        Ask a head teacher or the school admin.
      </Alert>
    );
  }
  return children;
}

/** Promote students at year end (05/08). */
export function PromotionPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Students / Promote"
        title="Promote students"
        description="Move students to their next class for the new academic year"
      />
      <RequiresAccess module="students" action="edit">
        <WholeSchoolOnly>
          <PromotionFlow />
        </WholeSchoolOnly>
      </RequiresAccess>
    </>
  );
}
