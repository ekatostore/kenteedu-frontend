"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { FilterChips } from "@repo/ui/filter-chips";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";

import { CATEGORIES, useMarkAllRead, useNotifications, type NotificationFilter } from "./api";
import { AudienceCard } from "./audience-card";
import { NotificationList } from "./notification-list";
import { PreferencesCard } from "./preferences-card";

function emptyText(filter: NotificationFilter): string {
  if (filter === "unread") return "You’re all caught up.";
  if (filter === "all") return "No notifications yet. New join requests and alerts appear here.";
  return "Nothing in this category.";
}

/** Screen 02/13: my notifications, how I get them, and who hears about new requests. */
export function NotificationsPage() {
  const { can } = useSession();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [now] = useState(() => new Date());
  const notifications = useNotifications(filter);
  const markAll = useMarkAllRead();

  const first = notifications.data?.pages[0];
  const unread = first?.unread_count;
  const byCategory = first?.unread_by_category ?? {};
  const items = notifications.data?.pages.flatMap((page) => page.results) ?? [];

  const chips = [
    { value: "all", label: "All" },
    { value: "unread", label: "Unread", count: unread || undefined },
    ...CATEGORIES.map((category) => ({
      value: category.value,
      label: category.label,
      count: byCategory[category.value] || undefined,
    })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Onboarding / Notifications"
        title="Notifications"
        description={
          unread === undefined ? undefined : unread === 0 ? "Nothing unread" : `${unread} unread`
        }
        actions={
          <Button
            variant="outline"
            loading={markAll.isPending}
            loadingText="Marking…"
            disabled={!unread}
            onClick={() => markAll.mutate()}
          >
            <Check aria-hidden="true" /> Mark all as read
          </Button>
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card aria-labelledby="list-heading" className="flex flex-col gap-6">
          <h2 id="list-heading" className="sr-only">
            Your notifications
          </h2>
          <FilterChips label="Show" chips={chips} value={filter} onChange={setFilter} />

          {markAll.isError && (
            <Alert tone="danger" role="alert">
              {markAll.error.message}
            </Alert>
          )}

          {notifications.isPending && (
            <div role="status" aria-label="Loading notifications" className="flex flex-col gap-2">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-20 rounded-xl" />
              ))}
            </div>
          )}

          {notifications.isError && (
            <div className="flex flex-col items-start gap-4">
              <Alert tone="danger" role="alert" title="We couldn’t load your notifications">
                {notifications.error.message}
              </Alert>
              <Button variant="outline" onClick={() => void notifications.refetch()}>
                Try again
              </Button>
            </div>
          )}

          {notifications.isSuccess &&
            (items.length > 0 ? (
              <NotificationList items={items} now={now} />
            ) : (
              <p className="py-8 text-center font-sans text-body-sm text-muted">
                {emptyText(filter)}
              </p>
            ))}

          {notifications.hasNextPage && (
            <Button
              variant="outline"
              className="self-center"
              loading={notifications.isFetchingNextPage}
              loadingText="Loading…"
              onClick={() => void notifications.fetchNextPage()}
            >
              Show older
            </Button>
          )}
        </Card>

        <div className="flex min-w-0 flex-col gap-6">
          <PreferencesCard />
          {can("onboarding.view") && <AudienceCard />}
        </div>
      </div>
    </>
  );
}
