"use client";

import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useSession } from "@/features/auth/session";
import { useUnreadCounts } from "@/features/notifications/api";
import { useSchoolBrand } from "@/features/school/api";
import { SchoolMark } from "@/features/school/school-mark";

import { activeHref, navigationFor } from "./navigation";

/** The green sidebar (04/01): the school, sections of links, the term at the bottom. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { account } = useSession();
  const school = useSchoolBrand();
  const sections = navigationFor(account);
  const current = activeHref(pathname, sections);
  const name = school.data?.name ?? account.school.name;
  const counts = useUnreadCounts();
  const unreadMessages = counts.data?.messages ?? 0;

  return (
    <div className="flex h-full flex-col bg-brand text-on-dark">
      <KenteStripe size="sm" />
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="flex items-center gap-3 px-5 pt-6 pb-5"
      >
        <SchoolMark name={name} initial={school.data?.initial} logoUrl={school.data?.logo_url} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-display text-title font-bold text-white">{name}</span>
          {school.data?.motto && (
            <span className="truncate font-sans text-caption text-on-dark-muted">
              {school.data.motto}
            </span>
          )}
        </span>
      </Link>

      <nav aria-label="School" className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {sections.map((section) => (
          <div key={section.label ?? "top"} className="mt-4 first:mt-0">
            {section.label && (
              <p className="px-3 pb-2 font-sans text-micro font-bold tracking-[0.14em] text-on-dark-muted uppercase">
                {section.label}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = item.href === current;
                const badge = item.href === "/messages" ? unreadMessages : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 font-sans text-body-sm",
                        "hover-tint [--tint:rgb(255_255_255/0.06)]",
                        active ? "bg-white/10 font-bold text-white" : "text-on-dark",
                      )}
                    >
                      <span>{item.label}</span>
                      {badge > 0 && (
                        <span className="ms-auto rounded-full bg-accent px-2 py-0.5 text-caption font-bold text-accent-foreground">
                          {badge > 99 ? "99+" : badge}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                      {active && (
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {account.calendar?.label && (
        <p className="mx-5 border-t border-white/10 py-4 font-sans text-caption text-on-dark-muted">
          {account.calendar.label}
        </p>
      )}
    </div>
  );
}
