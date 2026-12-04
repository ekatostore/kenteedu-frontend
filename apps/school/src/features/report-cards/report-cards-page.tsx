"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, ArrowRight, Download, Printer, Send, Undo2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useAttendanceClasses } from "@/features/attendance/api";
import { useSession } from "@/features/auth/session";
import { useExamOptions, useGradebookChoices } from "@/features/exams/api";
import { ExamsFrame } from "@/features/exams/exams-frame";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";
import { dayMonth } from "@/lib/format";

import {
  useCard,
  useClassCards,
  useMyCards,
  usePublishCards,
  useUnpublishCards,
  type ClassCards,
} from "./api";
import { RemarksPanel } from "./remarks-panel";
import { ReportCardSheet } from "./report-card-sheet";
import { cardHref, neighbours, notApprovedLine, remarksLine } from "./report-cards";

const PDF = "application/pdf, application/json";
const control = "flex flex-col gap-1";
const labelClass = "font-sans text-label text-muted";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function PublishDialog({
  open,
  list,
  term,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  list: ClassCards;
  term: string;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const publish = usePublishCards();
  const [notify, setNotify] = useState(true);
  const name = list.school_class.name;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) publish.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title={`Publish ${name}’s report cards?`}
        description={`${list.students} ${list.students === 1 ? "card" : "cards"} for ${list.term.name}. Parents and students see them in the portal once published.`}
      >
        <DialogBody>
          {publish.isError && (
            <Alert tone="danger" role="alert">
              {message(publish.error)}
            </Alert>
          )}
          <Checkbox
            checked={notify}
            onChange={(event) => setNotify(event.target.checked)}
            label="Tell each primary guardian the report card is ready"
            description="Uses the “Report card ready” message. Only the first time each card is published."
          />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            loading={publish.isPending}
            loadingText="Publishing…"
            onClick={() =>
              publish.mutate(
                { school_class: list.school_class.id, term: term || undefined, notify },
                {
                  onSuccess: (result) => {
                    onDone(
                      `${result.published} ${result.published === 1 ? "report card" : "report cards"} published for ${name}.` +
                        (result.sms_queued > 0 ? ` ${result.sms_queued} SMS on their way.` : ""),
                    );
                    onOpenChange(false);
                  },
                },
              )
            }
          >
            <Send aria-hidden="true" /> Publish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UnpublishDialog({
  open,
  list,
  term,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  list: ClassCards;
  term: string;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const unpublish = useUnpublishCards();
  const name = list.school_class.name;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) unpublish.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title={`Unpublish ${name}’s report cards?`}
        description="Parents and students stop seeing them until you publish again. Unpublish to correct remarks or send results back to a teacher."
      >
        <DialogBody>
          {unpublish.isError && (
            <Alert tone="danger" role="alert">
              {message(unpublish.error)}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={unpublish.isPending}
            loadingText="Unpublishing…"
            onClick={() =>
              unpublish.mutate(
                { school_class: list.school_class.id, term: term || undefined },
                {
                  onSuccess: (result) => {
                    onDone(
                      `${result.unpublished} ${result.unpublished === 1 ? "report card" : "report cards"} unpublished for ${name}.`,
                    );
                    onOpenChange(false);
                  },
                },
              )
            }
          >
            Unpublish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StaffCards() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const whole = account.role.data_scope === "all";
  const term = params.get("term") ?? "";
  const options = useExamOptions(term);
  const attendance = useAttendanceClasses(can("attendance"));
  const choices = useGradebookChoices(term);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"print" | "download" | null>(null);
  const [dialog, setDialog] = useState<"publish" | "unpublish" | null>(null);

  // Report cards are the class teacher's: a teacher sees the classes they're class teacher
  // of (the attendance picker lists exactly those); whole-school staff see every class.
  const fromAttendance = attendance.data?.results;
  const classes = whole
    ? (fromAttendance ?? [
        ...new Map(
          (choices.data?.results ?? []).map((item) => [
            item.school_class.id,
            { ...item.school_class, is_class_teacher: false, class_teacher: null },
          ]),
        ).values(),
      ])
    : (fromAttendance ?? []).filter((item) => item.is_class_teacher);
  const fallbackClass = whole
    ? undefined
    : (classes.find((item) => item.is_class_teacher) ?? classes[0]);
  const classId = params.get("class") ?? fallbackClass?.id ?? "";
  const list = useClassCards(classId, term);
  const rows = list.data?.results ?? [];
  const studentId = params.get("student") ?? rows[0]?.student.id ?? "";
  const card = useCard(classId ? studentId : "", term);
  const place = neighbours(rows, studentId);
  const leads = classes.find((item) => item.id === classId)?.is_class_teacher ?? false;
  const canWrite = can("report_cards", "edit") && (whole || leads);
  const canPublish = can("report_cards", "edit") && whole;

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
    setProblem(null);
    change(next);
  };

  async function file(kind: "print" | "download") {
    setBusy(kind);
    setProblem(null);
    try {
      const query = { term: term || undefined };
      if (kind === "print")
        await openFile("v1/exams/report-cards/pdf/", { ...query, school_class: classId }, PDF);
      else
        await downloadFile(
          `v1/exams/report-cards/${studentId}/pdf/`,
          query,
          "report-card.pdf",
          PDF,
        );
    } catch (failure) {
      setProblem(message(failure));
    } finally {
      setBusy(null);
    }
  }

  const data = list.data;
  const allPublished = data ? data.students > 0 && data.published === data.students : false;
  const terms = options.data?.terms ?? [];

  return (
    <ExamsFrame
      tab="report-cards"
      module="report_cards"
      eyebrow="Academics / Exams & results"
      title="Report cards"
      description={
        data
          ? `${data.school_class.name} · ${data.term.name} · ${data.students} ${data.students === 1 ? "report card" : "report cards"}`
          : "Each student’s terminal report, built from the approved gradebooks."
      }
      actions={
        data && data.students > 0 ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              loading={busy === "print"}
              loadingText="Opening…"
              onClick={() => void file("print")}
            >
              <Printer aria-hidden="true" /> Print class
            </Button>
            {studentId && (
              <Button
                variant="outline"
                loading={busy === "download"}
                loadingText="Downloading…"
                onClick={() => void file("download")}
              >
                <Download aria-hidden="true" /> Download PDF
              </Button>
            )}
            {canPublish && data.published > 0 && (
              <Button variant="outline" onClick={() => setDialog("unpublish")}>
                <Undo2 aria-hidden="true" /> Unpublish
              </Button>
            )}
            {canPublish && !allPublished && (
              <Button disabled={!data.all_approved} onClick={() => setDialog("publish")}>
                <Send aria-hidden="true" /> Publish to parents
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
            <label htmlFor="cards-class" className={labelClass}>
              Class
            </label>
            <NativeSelect
              id="cards-class"
              className="w-auto min-w-40"
              value={classId}
              onChange={(event) => pick({ class: event.target.value, student: "" })}
            >
              <option value="">Choose a class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          {rows.length > 0 && (
            <>
              <div className={control}>
                <label htmlFor="cards-student" className={labelClass}>
                  Student
                </label>
                <NativeSelect
                  id="cards-student"
                  className="w-auto min-w-56"
                  value={studentId}
                  onChange={(event) => pick({ student: event.target.value })}
                >
                  {rows.map((row, index) => (
                    <option key={row.student.id} value={row.student.id}>
                      {`${row.student.full_name} (${index + 1} of ${rows.length})`}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!place.previous}
                  onClick={() => place.previous && pick({ student: place.previous })}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span className="sr-only">Previous student</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!place.next}
                  onClick={() => place.next && pick({ student: place.next })}
                >
                  <ArrowRight aria-hidden="true" />
                  <span className="sr-only">Next student</span>
                </Button>
              </div>
            </>
          )}
          {terms.length > 1 && options.data && (
            <div className={control}>
              <label htmlFor="cards-term" className={labelClass}>
                Term
              </label>
              <NativeSelect
                id="cards-term"
                className="w-auto min-w-40"
                value={term || options.data.term.id}
                onChange={(event) => pick({ term: event.target.value, student: "" })}
              >
                {terms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {data && data.students > 0 && (
            <div className="ms-auto flex flex-wrap gap-2">
              <Badge tone={data.remarks_done === data.students ? "success" : "warning"}>
                {remarksLine(data)}
              </Badge>
              <Badge tone={allPublished ? "success" : data.published > 0 ? "info" : "neutral"}>
                {allPublished
                  ? "Published"
                  : data.published > 0
                    ? `${data.published} published`
                    : "Not published"}
              </Badge>
            </div>
          )}
        </div>

        {data && !data.all_approved && data.students > 0 && (
          <Alert tone="warning" title="Results aren’t all approved yet" className="print:hidden">
            {`Waiting for: ${notApprovedLine(data.not_approved)}. Report cards can be published once every subject is approved.`}
            {whole && (
              <>
                {" "}
                <Link href="/exams/approval" className="font-bold underline">
                  Go to results approval
                </Link>
              </>
            )}
          </Alert>
        )}

        {!classId ? (
          <p className="rounded-2xl border border-dashed border-line py-12 text-center font-sans text-body-sm text-muted">
            {(attendance.isLoading || choices.isLoading) && classes.length === 0
              ? "Loading your classes…"
              : classes.length === 0
                ? "Report cards are written by class teachers. You aren’t class teacher of a class this term."
                : "Choose a class to see its report cards."}
          </p>
        ) : list.isPending ? (
          <Skeleton className="h-[40rem] rounded-2xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load these report cards">
            {list.error.message}
          </Alert>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            This class has no students this term.
          </p>
        ) : card.isPending ? (
          <Skeleton className="h-[40rem] rounded-2xl" />
        ) : card.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load this report card">
            {card.error.message}
          </Alert>
        ) : (
          <div
            className={canWrite ? "grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_22rem]" : ""}
          >
            <ReportCardSheet card={card.data} showDraftMarks />
            {canWrite && (
              <RemarksPanel
                key={`${card.data.student.id}:${term}`}
                card={card.data}
                term={term}
                head={whole}
                onSaved={setNotice}
                next={place.next ? () => pick({ student: place.next ?? "" }) : undefined}
              />
            )}
          </div>
        )}
      </div>
      {data && (
        <>
          <PublishDialog
            open={dialog === "publish"}
            list={data}
            term={term}
            onOpenChange={(open) => setDialog(open ? "publish" : null)}
            onDone={setNotice}
          />
          <UnpublishDialog
            open={dialog === "unpublish"}
            list={data}
            term={term}
            onOpenChange={(open) => setDialog(open ? "unpublish" : null)}
            onDone={setNotice}
          />
        </>
      )}
    </ExamsFrame>
  );
}

function FamilyCards() {
  const { can } = useSession();
  const mine = useMyCards(can("report_cards"));
  const cards = mine.data?.results ?? [];
  return (
    <>
      <PageHeader
        title="Report cards"
        description="Each term’s report card, once the school publishes it."
      />
      <RequiresAccess module="report_cards">
        {mine.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : mine.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load your report cards">
            {mine.error.message}
          </Alert>
        ) : cards.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line py-12 text-center font-sans text-body-sm text-muted">
            No report cards are published yet. They appear here once the school publishes them.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {cards.map((item) => (
              <li key={`${item.student.id}:${item.term.id}`}>
                <Link
                  href={cardHref(item.student.id, item.term.id)}
                  className="hover-tint flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-line bg-surface-raised p-5 font-sans"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body font-bold text-ink">{item.student.full_name}</span>
                    <span className="text-body-sm text-ink-soft">
                      {[item.term.name, item.term.year, item.school_class]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {item.published_at && (
                    <span className="text-caption text-muted">
                      Published {dayMonth(item.published_at.slice(0, 10))}
                    </span>
                  )}
                  <span className="font-bold text-success">Open</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </RequiresAccess>
    </>
  );
}

/** Report cards (06/08): a class's cards for staff; published cards for parents and students. */
export function ReportCardsPage() {
  const { account } = useSession();
  return account.role.kind === "staff" ? <StaffCards /> : <FamilyCards />;
}
