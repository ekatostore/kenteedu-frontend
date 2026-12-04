"use client";

import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { cn } from "@repo/ui/cn";
import { Skeleton } from "@repo/ui/skeleton";
import {
  ArrowRightLeft,
  Bell,
  CalendarCheck,
  CalendarX,
  History,
  MessageSquare,
  NotebookPen,
  Send,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";

import { stamp } from "@/lib/format";

import { useActivity, type ActivityItem } from "./api";

const LOOKS: Record<string, { title?: string; Icon: LucideIcon; tone: string }> = {
  "onboarding_request.created": {
    title: "Request submitted",
    Icon: Send,
    tone: "bg-success-soft text-success-ink",
  },
  "onboarding_request.team_notified": {
    title: "Onboarding team notified",
    Icon: Bell,
    tone: "bg-accent text-accent-foreground",
  },
  "onboarding_request.confirmation_sent": {
    title: "Confirmation sent to school",
    Icon: MessageSquare,
    tone: "bg-info-soft text-info-ink",
  },
  "onboarding_request.assigned": { Icon: UserRoundCheck, tone: "bg-neutral-soft text-neutral-ink" },
  "onboarding_request.stage_changed": {
    Icon: ArrowRightLeft,
    tone: "bg-accent-soft text-accent-ink",
  },
  "onboarding_request.note_added": { Icon: NotebookPen, tone: "bg-neutral-soft text-neutral-ink" },
  "onboarding_request.demo_scheduled": {
    title: "Demo booked",
    Icon: CalendarCheck,
    tone: "bg-info-soft text-info-ink",
  },
  "onboarding_request.demo_cancelled": {
    title: "Demo cancelled",
    Icon: CalendarX,
    tone: "bg-danger-soft text-danger-ink",
  },
};

function look(item: ActivityItem) {
  const found = LOOKS[item.action];
  return {
    title: found?.title ?? item.action_label,
    Icon: found?.Icon ?? History,
    tone: found?.tone ?? "bg-neutral-soft text-neutral-ink",
  };
}

/** Everything that happened to the request (02/12), newest first, from the audit log. */
export function ActivityCard({ requestId }: { requestId: string }) {
  const activity = useActivity(requestId);
  const items = activity.data;

  return (
    <Card aria-labelledby="activity-heading">
      <CardHeader>
        <CardTitle id="activity-heading">Activity</CardTitle>
      </CardHeader>
      {activity.isPending && <Skeleton className="h-32 rounded-lg" />}
      {activity.isError && (
        <p className="font-sans text-body-sm text-danger">We couldn’t load the activity.</p>
      )}
      {items && items.length === 0 && (
        <p className="font-sans text-body-sm text-muted">Nothing has happened yet.</p>
      )}
      {items && items.length > 0 && (
        <ol className="flex flex-col">
          {items.map((item, index) => {
            const { title, Icon, tone } = look(item);
            const last = index === items.length - 1;
            return (
              <li key={item.id} className="relative flex gap-4 pb-5 last:pb-0">
                {!last && (
                  <span
                    aria-hidden="true"
                    className="absolute top-10 bottom-0 left-[1.1875rem] w-px bg-line"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative flex size-10 shrink-0 items-center justify-center rounded-full",
                    tone,
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5 font-sans">
                  <p className="text-body-sm font-bold text-ink">{title}</p>
                  {item.summary && (
                    <p className="text-body-sm break-words text-muted">{item.summary}</p>
                  )}
                  <p className="text-caption text-muted">
                    <time dateTime={item.occurred_at}>{stamp(item.occurred_at)}</time>
                    {item.who && item.who !== "System" ? ` · ${item.who}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
