"use client";

import { Badge } from "@repo/ui/badge";
import { Input } from "@repo/ui/input";
import { Bell, Menu, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { env, environmentLabel } from "@/config/env";
import { useSession } from "@/features/auth/session";

import { useBadges } from "./status";
import { UserMenu } from "./user-menu";

const environmentTone = {
  production: "danger",
  preview: "warning",
  development: "neutral",
  test: "neutral",
} as const;

/** Search, which environment this is, notifications and the account menu (02/02). */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const router = useRouter();
  const { can } = useSession();
  const { unreadNotifications } = useBadges();
  const [query, setQuery] = useState("");

  function search(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q) router.push(`/schools?q=${encodeURIComponent(q)}`);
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

      {can("schools.view") && (
        <form role="search" onSubmit={search} className="relative hidden max-w-md flex-1 md:block">
          <label htmlFor="console-search" className="sr-only">
            Search schools and subdomains
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="console-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search schools, subdomains…"
            className="min-h-11 pl-10"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Badge tone={environmentTone[env.NEXT_PUBLIC_APP_ENV]} className="hidden sm:inline-flex">
          {environmentLabel[env.NEXT_PUBLIC_APP_ENV]}
        </Badge>
        <Link
          href="/notifications"
          className="hover-tint relative inline-flex size-11 items-center justify-center rounded-lg border border-field"
        >
          <Bell aria-hidden="true" className="size-5" />
          <span className="sr-only">
            Notifications{unreadNotifications ? `, ${unreadNotifications} unread` : ""}
          </span>
          {unreadNotifications ? (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1 text-micro font-bold text-white"
            >
              {unreadNotifications > 99 ? "99+" : unreadNotifications}
            </span>
          ) : null}
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
