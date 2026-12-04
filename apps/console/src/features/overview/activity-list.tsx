import { cn } from "@repo/ui/cn";
import {
  Building2,
  CreditCard,
  Database,
  History,
  Lock,
  Tag,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { when } from "@/lib/format";

import type { Activity } from "./api";

const LOCKS = new Set(["school.read_only", "school.locked", "school.suspended"]);

function iconFor(activity: Activity): { Icon: LucideIcon; tone: string } {
  if (LOCKS.has(activity.action)) return { Icon: Lock, tone: "bg-danger-soft text-danger-ink" };
  switch (activity.category) {
    case "schools":
      return { Icon: Building2, tone: "bg-success-soft text-success-ink" };
    case "databases":
      return { Icon: Database, tone: "bg-accent-soft text-accent-ink" };
    case "payments":
      return { Icon: CreditCard, tone: "bg-info-soft text-info-ink" };
    case "pricing":
      return { Icon: Tag, tone: "bg-accent-soft text-accent-ink" };
    case "team":
    case "access":
      return { Icon: UserRound, tone: "bg-neutral-soft text-neutral-ink" };
    default:
      return { Icon: History, tone: "bg-neutral-soft text-neutral-ink" };
  }
}

/** Recent platform activity (02/02): the latest audit events. */
export function ActivityList({ items }: { items: Activity[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((item, index) => {
        const { Icon, tone } = iconFor(item);
        const heading =
          item.title && item.title !== item.action_label
            ? `${item.action_label} · ${item.title}`
            : item.action_label;
        return (
          <li
            key={`${item.occurred_at}-${index}`}
            className="flex items-start gap-4 border-b border-line py-4 font-sans last:border-0"
          >
            <span
              aria-hidden="true"
              className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tone)}
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body-sm font-semibold text-ink">{heading}</p>
              {(item.summary || item.who) && (
                <p className="truncate text-caption text-muted">
                  {[item.summary, item.who].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            <time
              dateTime={item.occurred_at}
              className="shrink-0 text-body-sm text-muted tabular-nums"
            >
              {when(item.occurred_at)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
