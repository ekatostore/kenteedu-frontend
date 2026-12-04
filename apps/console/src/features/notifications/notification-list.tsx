"use client";

import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CreditCard,
  Lock,
  Receipt,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { clock } from "@/lib/format";

import { consolePath, useMarkRead, type Notification } from "./api";
import { groupByDay } from "./group";

const LOOKS: Record<string, { Icon: LucideIcon; tone: string }> = {
  "onboarding.new_request": { Icon: Building2, tone: "bg-accent text-accent-foreground" },
  "databases.job_failed": { Icon: TriangleAlert, tone: "bg-danger-soft text-danger-ink" },
  "billing.payment_received": { Icon: CreditCard, tone: "bg-success-soft text-success-ink" },
  "billing.trial_ending": { Icon: CalendarClock, tone: "bg-info-soft text-info-ink" },
  "billing.invoice_overdue": { Icon: Receipt, tone: "bg-danger-soft text-danger-ink" },
  "billing.read_only": { Icon: Lock, tone: "bg-danger-soft text-danger-ink" },
};

const CATEGORY_LOOKS: Record<string, { Icon: LucideIcon; tone: string }> = {
  onboarding: { Icon: Building2, tone: "bg-accent-soft text-accent-ink" },
  billing: { Icon: CreditCard, tone: "bg-info-soft text-info-ink" },
  databases: { Icon: TriangleAlert, tone: "bg-danger-soft text-danger-ink" },
};

function lookFor(item: Notification) {
  return (
    LOOKS[item.event] ??
    CATEGORY_LOOKS[item.category] ?? { Icon: Bell, tone: "bg-neutral-soft text-neutral-ink" }
  );
}

function Item({ item }: { item: Notification }) {
  const markRead = useMarkRead();
  const { Icon, tone } = lookFor(item);
  const href = consolePath(item.link);
  const unread = !item.is_read;
  const isAlert = item.category === "databases";

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-4 rounded-xl border p-4 font-sans sm:flex-nowrap",
        unread ? "border-accent-line bg-surface-subtle" : "border-transparent",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("flex size-11 shrink-0 items-center justify-center rounded-lg", tone)}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-body-sm font-bold break-words text-ink">
          {unread && <span className="sr-only">Unread: </span>}
          {item.title}
        </p>
        {item.body && <p className="text-caption break-words text-muted">{item.body}</p>}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        {href ? (
          <Button asChild size="sm" variant={unread && !isAlert ? "primary" : "outline"}>
            <Link href={href} onClick={() => unread && markRead.mutate(item.id)}>
              {item.action_label || "Open"}
            </Link>
          </Button>
        ) : (
          unread && (
            <Button
              variant="ghost"
              size="sm"
              loading={markRead.isPending}
              onClick={() => markRead.mutate(item.id)}
            >
              <Check aria-hidden="true" /> Mark as read
            </Button>
          )
        )}
        <time
          dateTime={item.created_at}
          className="w-12 text-right text-caption text-muted tabular-nums"
        >
          {clock(item.created_at)}
        </time>
        <span
          aria-hidden="true"
          className={cn("size-2 shrink-0 rounded-full", unread ? "bg-danger" : "bg-transparent")}
        />
      </div>
    </li>
  );
}

/** Notifications grouped by day (02/13), newest first. */
export function NotificationList({ items, now }: { items: Notification[]; now: Date }) {
  return (
    <div className="flex flex-col gap-6">
      {groupByDay(items, now).map((group) => (
        <section key={group.heading}>
          <h3 className="mb-3 font-sans text-micro font-bold tracking-[0.12em] text-muted uppercase">
            {group.heading}
          </h3>
          <ul className="flex flex-col gap-2">
            {group.items.map((item) => (
              <Item key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
