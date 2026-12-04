"use client";

import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { activeHref, visibleNavigation } from "@/config/navigation";
import { env, environmentLabel } from "@/config/env";
import { useSession } from "@/features/auth/session";

import { ConsoleLogo } from "./console-logo";
import { useApiHealth, useBadges } from "./status";

/** The dark sidebar (02/02): sections of links, gold counts, the system status. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { can } = useSession();
  const sections = visibleNavigation(can);
  const current = activeHref(pathname, sections);
  const badges = useBadges();
  const health = useApiHealth();

  return (
    <div className="flex h-full flex-col bg-ink-deep text-on-dark">
      <KenteStripe size="sm" />
      <div className="px-5 pt-6 pb-5">
        <ConsoleLogo placement="sidebar" />
      </div>

      <nav aria-label="Console" className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-6">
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
                const badge = item.badge ? badges[item.badge] : undefined;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 font-sans text-body-sm",
                        "hover-tint [--tint:rgb(255_255_255/0.06)]",
                        active ? "bg-accent/15 font-bold text-white" : "text-on-dark",
                      )}
                    >
                      <span>{item.label}</span>
                      {badge ? (
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-micro font-bold text-accent-foreground">
                          <span aria-hidden="true">{badge > 99 ? "99+" : badge}</span>
                          <span className="sr-only">{`, ${badge} new`}</span>
                        </span>
                      ) : (
                        active && (
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                        )
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mx-5 border-t border-white/10 py-4 font-sans text-caption">
        <p role="status" className="flex items-center gap-2 text-on-dark">
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              health === "ok" ? "bg-success" : health === "down" ? "bg-danger" : "bg-on-dark-muted",
            )}
          />
          {health === "ok"
            ? "All systems normal"
            : health === "down"
              ? "The API isn’t answering"
              : "Checking the API…"}
        </p>
        <p className="mt-1 text-on-dark-muted">
          {environmentLabel[env.NEXT_PUBLIC_APP_ENV]} · {env.NEXT_PUBLIC_APP_VERSION}
        </p>
      </div>
    </div>
  );
}
