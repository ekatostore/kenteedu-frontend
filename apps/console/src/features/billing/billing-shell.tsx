"use client";

import { cn } from "@repo/ui/cn";
import { PageHeader } from "@repo/ui/page-header";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const TABS = [
  { href: "/billing/invoices", label: "Invoices" },
  { href: "/billing/subscriptions", label: "Subscriptions" },
  { href: "/billing/payments", label: "Payments" },
  { href: "/billing/renewals", label: "Renewal calendar" },
] as const;

/** 02/08's header and its four tabs. Each tab is its own address. */
export function BillingShell({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <PageHeader
        eyebrow="Billing"
        title="Subscriptions & invoices"
        description="Platform billing to schools · amounts in GH₵"
        actions={actions}
        className="mb-5"
      />
      <nav aria-label="Billing" className="tab-strip mb-6">
        <ul className="flex min-w-max gap-2">
          {TABS.map((tab) => {
            const current = pathname === tab.href;
            return (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                    current
                      ? "border-accent font-bold text-ink"
                      : "border-transparent text-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {children}
    </>
  );
}
