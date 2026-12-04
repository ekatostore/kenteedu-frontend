"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FilterChips } from "@repo/ui/filter-chips";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { ArrowLeft, Paperclip } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";

import { useReport, useReports, useReviewReport } from "./api";

/** Messages → Reports (C1): messages people reported to the school, for the staff who
 * look after safeguarding (Messages: delete). */

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const card = "flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5";

function Reports() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = params.get("status") === "closed" ? "closed" : "open";
  const page = params.get("page") ?? "";
  const list = useReports(status, page);
  const go = (next: Record<string, string>) => {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    router.replace(`${pathname}?${query.toString()}`, { scroll: false });
  };
  return (
    <>
      <PageHeader
        eyebrow="Communication / Messages"
        title="Reported messages"
        description="Messages people reported to the school. Each report shows the message as it was sent, even if it was deleted since."
        actions={
          <Button variant="outline" asChild>
            <Link href="/messages">
              <ArrowLeft aria-hidden="true" /> Messages
            </Link>
          </Button>
        }
      />
      <div className="flex flex-col gap-4">
        <FilterChips
          label="Show"
          chips={[
            { value: "open", label: "To review" },
            { value: "closed", label: "Reviewed" },
          ]}
          value={status}
          onChange={(value) => go({ status: value === "open" ? "" : value, page: "" })}
        />
        {list.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert">
            {list.error.message}
          </Alert>
        ) : list.data.results.length === 0 ? (
          <p className="py-10 text-center font-sans text-body-sm text-muted">
            {status === "open" ? "Nothing to review." : "No reviewed reports yet."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {list.data.results.map((report) => (
              <li key={report.id}>
                <Link href={`/messages/reports/${report.id}`} className={cn(card, "hover-tint")}>
                  <span className="flex flex-wrap items-center gap-2 font-sans">
                    <Badge tone={report.reason === "safety" ? "danger" : "warning"}>
                      {report.reason_label}
                    </Badge>
                    {status === "closed" && <Badge>{report.status_label}</Badge>}
                    <span className="text-caption text-muted">{stamp(report.created_at)}</span>
                  </span>
                  <span className="font-sans text-body text-ink">
                    <strong>{report.sender_name || "Someone"}:</strong> “{report.body || "(a file)"}
                    ”
                  </span>
                  <span className="font-sans text-caption text-muted">
                    Reported by {report.reported_by}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {list.data && list.data.total_pages > 1 && (
          <Pagination
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="reports"
            onPageChange={(next) => go({ page: String(next) })}
          />
        )}
      </div>
    </>
  );
}

function Report({ id }: { id: string }) {
  const confirm = useConfirm();
  const report = useReport(id);
  const review = useReviewReport(id);
  const [note, setNote] = useState("");
  if (report.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (report.isError) {
    return (
      <Alert tone="danger" role="alert">
        {report.error.message}
      </Alert>
    );
  }
  const data = report.data;
  const open = data.status === "open";
  return (
    <>
      <PageHeader
        eyebrow="Communication / Messages / Reports"
        title={data.reason_label}
        description={`Reported by ${data.reported_by} · ${stamp(data.created_at)}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/messages/reports">
              <ArrowLeft aria-hidden="true" /> All reports
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className={card} aria-label="The conversation">
          <h2 className="font-display text-title text-ink">
            {data.conversation || "Conversation"}
          </h2>
          {data.context.length === 0 ? (
            <p className="font-sans text-body-sm text-muted">
              The conversation is no longer kept. The message as reported:
              <span className="mt-2 block text-body text-ink">“{data.body}”</span>
            </p>
          ) : (
            <ol className="flex flex-col gap-2">
              {data.context.map((message) => (
                <li
                  key={message.id}
                  className={cn(
                    "flex flex-col rounded-xl px-4 py-2 font-sans",
                    message.reported
                      ? "border-2 border-danger bg-danger-soft"
                      : message.system
                        ? "self-center text-caption text-ink-soft"
                        : "bg-surface-sunken",
                  )}
                >
                  {!message.system && (
                    <span className="text-caption text-muted">
                      <strong className="text-ink">{message.sender}</strong> ·{" "}
                      {stamp(message.created_at)}
                      {message.reported && " · reported"}
                    </span>
                  )}
                  <span className="text-body whitespace-pre-line text-ink">
                    {message.reported && data.message_deleted && data.body
                      ? `${data.body} (since deleted)`
                      : message.body}
                  </span>
                  {message.has_file && (
                    <span className="inline-flex items-center gap-1 text-caption text-muted">
                      <Paperclip aria-hidden="true" className="size-3.5" /> With a file
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
        <aside className={card} aria-label="Review">
          {data.note && (
            <div className="font-sans">
              <h3 className="text-body-sm font-bold text-ink">Their note</h3>
              <p className="text-body text-ink-soft">{data.note}</p>
            </div>
          )}
          {open ? (
            <>
              {review.error && (
                <Alert tone="danger" role="alert">
                  {problemOf(review.error)}
                </Alert>
              )}
              <label className="flex flex-col gap-1.5 font-sans text-body-sm font-bold text-ink">
                What you did (for the record)
                <textarea
                  rows={3}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="rounded-lg border border-field bg-surface-raised px-4 py-2.5 text-body font-normal text-ink focus-visible:outline-3 focus-visible:outline-success"
                />
              </label>
              <Button
                variant="danger"
                loading={review.isPending && review.variables?.action === "remove"}
                disabled={data.message_deleted}
                onClick={async () => {
                  const sure = await confirm({
                    title: "Remove this message for everyone?",
                    description:
                      "It disappears from the conversation, and everyone in it sees that the school removed a message. The report and the original text stay in the audit log.",
                    confirmLabel: "Remove the message",
                  });
                  if (sure) {
                    review.mutate({ action: "remove", note });
                  }
                }}
              >
                Remove the message
              </Button>
              <Button
                variant="outline"
                loading={review.isPending && review.variables?.action === "dismiss"}
                onClick={() => review.mutate({ action: "dismiss", note })}
              >
                No action needed
              </Button>
              <p className="font-sans text-caption text-muted">
                Either way the report and the original message stay in the audit log.
              </p>
            </>
          ) : (
            <Alert tone="success" title={data.status_label}>
              {`Reviewed by ${data.reviewed_by}${data.reviewed_at ? ` · ${stamp(data.reviewed_at)}` : ""}`}
              {data.review_note && <span className="mt-1 block">{data.review_note}</span>}
            </Alert>
          )}
        </aside>
      </div>
    </>
  );
}

export function ReportsPage() {
  return (
    <RequiresAccess module="messages" action="delete">
      <Reports />
    </RequiresAccess>
  );
}

export function ReportPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="messages" action="delete">
      <Report id={id} />
    </RequiresAccess>
  );
}
