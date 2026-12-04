"use client";

import { Input } from "@repo/ui/input";
import { Bell, Menu, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { useUnreadCounts } from "@/features/notifications/api";

import { CampusSwitcher } from "./campus-switcher";
import { UserMenu } from "./user-menu";

/** Search, the current term, notifications and the account menu (04/01). */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const router = useRouter();
  const { account, can } = useSession();
  const [query, setQuery] = useState("");
  const counts = useUnreadCounts();
  const unread = counts.data?.total ?? 0;

  function search(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q) router.push(`/students?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="sticky top-0 z-30 flex min-h-18 items-center gap-3 border-b border-line bg-surface-raised px-4 py-3 sm:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        className="hover-tint inline-flex size-11 items-center justify-center rounded-lg border border-field lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
        <span className="sr-only">Open menu</span>
      </button>

      {can("students") && (
        <form role="search" onSubmit={search} className="relative hidden max-w-md flex-1 md:block">
          <label htmlFor="school-search" className="sr-only">
            Search students
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="school-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search students…"
            className="min-h-11 pl-10"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <CampusSwitcher />
        {account.calendar && (
          <p className="hidden min-h-11 items-center gap-2 rounded-lg border border-field px-3 font-sans text-body-sm xl:flex">
            <span className="text-muted">Term</span>
            <span className="font-bold text-ink">
              {[
                account.calendar.year.short_name || account.calendar.year.name,
                account.calendar.term?.name,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </p>
        )}
        <Link
          href="/notifications"
          className="hover-tint relative inline-flex size-11 items-center justify-center rounded-lg border border-field"
        >
          <Bell aria-hidden="true" className="size-5" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 size-2.5 rounded-full bg-danger ring-2 ring-surface-raised"
            />
          )}
          <span className="sr-only">
            {unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          </span>
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
