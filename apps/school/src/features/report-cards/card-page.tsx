"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { ArrowLeft, Download, Printer } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile, openFile } from "@/lib/download";

import { useCard } from "./api";
import { ReportCardSheet } from "./report-card-sheet";

const PDF = "application/pdf, application/json";

/**
 * One report card (06/08) on its own address: where the "Report card ready" message links
 * (`/report-cards/<student>?term=<term>`), and what parents and students open.
 */
export function CardPage({ id }: { id: string }) {
  const { account } = useSession();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const card = useCard(id, term);
  const [busy, setBusy] = useState<"print" | "download" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const staff = account.role.kind === "staff";
  const data = card.data;
  const back =
    staff && data
      ? `/report-cards?${new URLSearchParams({ class: data.school_class.id, student: id, ...(term ? { term } : {}) }).toString()}`
      : "/report-cards";

  async function file(kind: "print" | "download") {
    setBusy(kind);
    setProblem(null);
    const path = `v1/exams/report-cards/${id}/pdf/`;
    const query = { term: term || undefined };
    try {
      if (kind === "print") await openFile(path, query, PDF);
      else await downloadFile(path, query, "report-card.pdf", PDF);
    } catch (failure) {
      setProblem(failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Report cards"
        title={data ? data.student.full_name : "Report card"}
        description={
          data
            ? [data.school_class.name, data.term.name, data.term.year].filter(Boolean).join(" · ")
            : undefined
        }
        actions={
          data ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                loading={busy === "print"}
                loadingText="Opening…"
                onClick={() => void file("print")}
              >
                <Printer aria-hidden="true" /> Print
              </Button>
              <Button
                loading={busy === "download"}
                loadingText="Downloading…"
                onClick={() => void file("download")}
              >
                <Download aria-hidden="true" /> Download PDF
              </Button>
            </div>
          ) : undefined
        }
      />
      <RequiresAccess module="report_cards">
        <div className="flex flex-col gap-5">
          <Link
            href={back}
            className="inline-flex items-center gap-2 self-start font-sans text-body-sm font-bold text-success print:hidden"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {staff ? "Back to the class’s report cards" : "All report cards"}
          </Link>
          {problem && (
            <Alert tone="danger" role="alert">
              {problem}
            </Alert>
          )}
          {card.isPending ? (
            <Skeleton className="h-[40rem] rounded-2xl" />
          ) : card.isError ? (
            <Alert
              tone={card.error instanceof ApiError && card.error.status === 404 ? "info" : "danger"}
              role="alert"
              title="We couldn’t open this report card"
            >
              {card.error.message}
            </Alert>
          ) : (
            <ReportCardSheet card={card.data} showDraftMarks={staff} />
          )}
        </div>
      </RequiresAccess>
    </>
  );
}
