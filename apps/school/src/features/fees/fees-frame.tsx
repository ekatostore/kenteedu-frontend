"use client";

import { Alert } from "@repo/ui/alert";
import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import Link from "next/link";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

export type FeesTab =
  "overview" | "structures" | "invoices" | "payments" | "discounts" | "defaulters";

const TABS: { key: FeesTab; label: string; href: string }[] = [
  { key: "overview", label: "Overview", href: "/fees" },
  { key: "structures", label: "Fee structure", href: "/fees/structures" },
  { key: "invoices", label: "Invoices", href: "/fees/invoices" },
  { key: "payments", label: "Payments", href: "/fees/payments" },
  { key: "discounts", label: "Discounts & scholarships", href: "/fees/discounts" },
  { key: "defaulters", label: "Defaulters", href: "/fees/defaulters" },
];

/**
 * Fees & payments' header and tabs (08/01). The school-wide pages are for staff who see the
 * whole school (the API's rule); parents get their own fees page.
 */
export function FeesFrame({
  tab,
  title = "Fees & payments",
  eyebrow = "Operations / Fees & payments",
  description,
  actions,
  children,
}: {
  tab: FeesTab | null;
  title?: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { account } = useSession();
  const whole = account.role.data_scope === "all";
  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={whole ? actions : undefined}
      />
      {tab && whole && (
        <nav aria-label="Fees & payments" className="tab-strip mb-6 print:hidden">
          <ul className="flex min-w-max gap-2">
            {TABS.map((item) => (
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
      <RequiresAccess module="fees">
        {whole ? (
          children
        ) : (
          <Alert tone="info" title="School-wide fees are for the office">
            Fees, invoices and payments for the whole school are for the bursar, the head teacher
            and administrators.
          </Alert>
        )}
      </RequiresAccess>
    </>
  );
}
