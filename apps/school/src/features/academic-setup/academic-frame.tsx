"use client";

import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import Link from "next/link";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

import { ACADEMIC_TABS, type AcademicTab } from "./academic";

/** Academic setup's header and tabs (06/01): each tab is its own address. */
export function AcademicFrame({
  tab,
  title = "Academic setup",
  eyebrow = "Administration / Academic setup",
  description = "Years, terms and departments that everything else is organised around.",
  actions,
  children,
}: {
  tab: AcademicTab;
  title?: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { can, account } = useSession();
  const promote = can("students", "edit") && account.role.data_scope === "all";
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />
      <nav aria-label="Academic setup" className="tab-strip mb-6">
        <ul className="flex min-w-max gap-2">
          {ACADEMIC_TABS.map((item) => (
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
          {promote && (
            <li>
              <Link
                href="/students/promote"
                className="inline-flex min-h-12 items-center border-b-2 border-transparent px-3 font-sans text-body-sm text-muted hover:text-ink"
              >
                Promotion rules
              </Link>
            </li>
          )}
        </ul>
      </nav>
      <RequiresAccess module="academic_setup">{children}</RequiresAccess>
    </>
  );
}
