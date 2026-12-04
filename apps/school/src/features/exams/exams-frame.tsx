"use client";

import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import Link from "next/link";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

export type ExamTab = "assessments" | "gradebook" | "timetable" | "approval" | "report-cards";

/** Exams & results header and tabs (06/06). Approval shows to whole-school staff only. */
export function ExamsFrame({
  tab,
  title,
  eyebrow,
  description,
  actions,
  module = "exams",
  children,
}: {
  tab: ExamTab;
  /** The module the page needs (report cards are their own module). */
  module?: string;
  title: string;
  eyebrow: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { can, account } = useSession();
  const whole = account.role.data_scope === "all";
  const tabs = [
    { key: "assessments", label: "Assessments", href: "/exams" },
    { key: "gradebook", label: "Gradebook", href: "/exams/gradebook" },
    { key: "timetable", label: "Exam timetable", href: "/exams/timetable" },
    ...(whole ? [{ key: "approval", label: "Results approval", href: "/exams/approval" }] : []),
    ...(can("report_cards")
      ? [{ key: "report-cards", label: "Report cards", href: "/report-cards" }]
      : []),
    ...(can("academic_setup")
      ? [{ key: "grading", label: "Grading scales", href: "/academic-setup/grading" }]
      : []),
  ];
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />
      <nav aria-label="Exams & results" className="tab-strip mb-6 print:hidden">
        <ul className="flex min-w-max gap-2">
          {tabs.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={item.key === tab ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                  item.key === tab
                    ? "border-accent font-bold text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <RequiresAccess module={module}>{children}</RequiresAccess>
    </>
  );
}
