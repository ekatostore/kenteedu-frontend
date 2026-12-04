"use client";

import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import Link from "next/link";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

export type AttendanceTab = "register" | "history" | "reports";

/** The attendance pages' header and tabs. Each tab keeps the class in its address. */
export function AttendanceFrame({
  tab,
  title,
  description,
  eyebrow,
  actions,
  classId,
  children,
}: {
  tab: AttendanceTab;
  title: string;
  description?: string;
  eyebrow: string;
  actions?: ReactNode;
  classId?: string;
  children: ReactNode;
}) {
  const { can, account } = useSession();
  const query = classId ? `?class=${classId}` : "";
  const tabs = [
    ...(can("attendance", "create")
      ? [{ key: "register" as const, label: "Take attendance", href: `/attendance${query}` }]
      : []),
    ...(account.role.kind === "staff"
      ? [{ key: "history" as const, label: "History", href: `/attendance/history${query}` }]
      : []),
    { key: "reports" as const, label: "Reports", href: "/attendance/reports" },
  ];
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />
      {tabs.length > 1 && (
        <nav aria-label="Attendance" className="tab-strip mb-6 print:hidden">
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
      )}
      <RequiresAccess module="attendance">{children}</RequiresAccess>
    </>
  );
}
