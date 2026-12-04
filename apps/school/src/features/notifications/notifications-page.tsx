"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FilterChips } from "@repo/ui/filter-chips";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { AlertTriangle, BarChart3, Bell, Check, CreditCard, Megaphone, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ComponentType } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { dayHeading, when } from "@/lib/format";

import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  usePreferences,
  useSavePreferences,
  type Notification,
  type Preference,
} from "./api";
import {
  byDay,
  CATEGORY_CHIPS,
  chipQuery,
  internalLink,
  preferenceChanges,
  type CategoryChip,
} from "./notifications";
import { PushCard } from "./push-card";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

const ICONS: Record<string, { Icon: ComponentType<{ className?: string }>; tone: string }> = {
  attendance: { Icon: AlertTriangle, tone: "bg-danger-soft text-danger-ink" },
  fees: { Icon: CreditCard, tone: "bg-success-soft text-success-ink" },
  academics: { Icon: BarChart3, tone: "bg-warning-soft text-warning-ink" },
  communication: { Icon: Megaphone, tone: "bg-info-soft text-info-ink" },
  system: { Icon: Users, tone: "bg-neutral-soft text-neutral-ink" },
};

function Item({ item }: { item: Notification }) {
  const read = useMarkRead();
  const look = ICONS[item.category] ?? { Icon: Bell, tone: "bg-neutral-soft text-neutral-ink" };
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", look.tone)}
      >
        <look.Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body font-bold text-ink">{item.title}</span>
        {item.body && (
          <span className="text-body-sm whitespace-pre-line text-ink-soft">{item.body}</span>
        )}
        {item.link && item.action_label && internalLink(item.link) && (
          <span className="mt-1 text-body-sm font-bold text-success">{item.action_label}</span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-caption text-muted">
        <time dateTime={item.created_at}>{when(item.created_at)}</time>
        {!item.read && (
          <>
            <span aria-hidden="true" className="size-2 rounded-full bg-danger" />
            <span className="sr-only">Unread</span>
          </>
        )}
      </span>
    </>
  );
  const row = cn(
    "flex w-full items-start gap-4 rounded-xl px-4 py-3 text-left font-sans",
    item.read ? "" : "bg-accent-soft/40",
  );
  if (item.link && internalLink(item.link)) {
    return (
      <Link
        href={item.link}
        className={cn(row, "hover-tint")}
        onClick={() => !item.read && read.mutate(item.id)}
      >
        {content}
      </Link>
    );
  }
  return (
    <div className={row}>
      {content}
      {!item.read && (
        <Button variant="ghost" size="sm" onClick={() => read.mutate(item.id)}>
          Mark as read<span className="sr-only">{`: ${item.title}`}</span>
        </Button>
      )}
    </div>
  );
}

type Channels = Pick<Preference, "in_app" | "sms" | "email" | "push">;
const CHANNELS: { key: keyof Channels; label: string }[] = [
  { key: "in_app", label: "In-app" },
  { key: "push", label: "Phone" },
  { key: "sms", label: "SMS" },
  { key: "email", label: "Email" },
];

function Settings() {
  const preferences = usePreferences();
  const save = useSavePreferences();
  const [typed, setTyped] = useState<Record<string, Channels>>({});
  const [saved, setSaved] = useState(false);
  const rows = preferences.data?.results ?? [];
  const changes = preferenceChanges(rows, typed);
  return (
    <section aria-labelledby="settings-heading" className={cn(card, "self-start")}>
      <h2 id="settings-heading" className="font-display text-title text-ink">
        My notification settings
      </h2>
      <PushCard />
      {preferences.isPending ? (
        <Skeleton className="mt-4 h-64 rounded-xl" />
      ) : preferences.isError ? (
        <Alert tone="danger" role="alert" className="mt-4">
          {preferences.error.message}
        </Alert>
      ) : (
        <>
          <div className="relative -mx-3 mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans">
              <caption className="sr-only">How you hear about each event</caption>
              <thead>
                <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                  <th scope="col" className="px-3 py-3 font-bold">
                    Event
                  </th>
                  {CHANNELS.map((channel) => (
                    <th key={channel.key} scope="col" className="px-3 py-3 text-center font-bold">
                      {channel.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const current = typed[row.event] ?? row;
                  return (
                    <tr key={row.event} className="border-b border-line last:border-0">
                      <th scope="row" className="px-3 py-3 text-body-sm font-bold text-ink">
                        {row.label}
                      </th>
                      {CHANNELS.map((channel) => {
                        const locked = row.locked.includes(
                          channel.key === "in_app" ? "in_app" : channel.key,
                        );
                        return (
                          <td key={channel.key} className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              className="size-5 cursor-pointer accent-success disabled:cursor-not-allowed"
                              aria-label={`${row.label}: ${channel.label}${locked ? " (set by the school)" : ""}`}
                              checked={current[channel.key]}
                              disabled={locked}
                              onChange={(event) => {
                                const on = event.target.checked;
                                setSaved(false);
                                setTyped((all) => ({
                                  ...all,
                                  [row.event]: {
                                    in_app: current.in_app,
                                    sms: current.sms,
                                    email: current.email,
                                    push: current.push,
                                    [channel.key]: on,
                                  },
                                }));
                              }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {save.isError && (
            <Alert tone="danger" role="alert" className="mt-4">
              {save.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              variant="brand"
              disabled={changes.length === 0}
              loading={save.isPending}
              loadingText="Saving…"
              onClick={() =>
                save.mutate(changes, {
                  onSuccess: () => {
                    setTyped({});
                    setSaved(true);
                  },
                })
              }
            >
              Save preferences
            </Button>
            <span role="status" className="font-sans text-body-sm text-success">
              {saved ? "Saved." : ""}
            </span>
          </div>
        </>
      )}
    </section>
  );
}

function Notifications() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("show") ?? "all";
  const chip: CategoryChip = CATEGORY_CHIPS.some((item) => item.value === raw)
    ? (raw as CategoryChip)
    : "all";
  const page = params.get("page") ?? "";
  const list = useNotifications({ ...chipQuery(chip), page: page || undefined });
  const markAll = useMarkAllRead();
  const unread = list.data?.unread;

  function change(next: { show?: string; page?: string }) {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value && !(key === "show" && value === "all")) query.set(key, value);
      else query.delete(key);
    }
    const text = query.toString();
    router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
  }

  const chips = CATEGORY_CHIPS.map((item) => ({
    value: item.value,
    label: item.label,
    count:
      item.value === "unread"
        ? unread?.total
        : item.value === "all"
          ? undefined
          : (unread?.by_category[item.value] ?? undefined) || undefined,
  }));

  return (
    <>
      <PageHeader
        title="Notifications"
        description={
          unread
            ? unread.total === 0
              ? "You’re up to date."
              : `${unread.total} unread`
            : undefined
        }
        actions={
          unread && unread.total > 0 ? (
            <Button
              variant="outline"
              loading={markAll.isPending}
              loadingText="Marking…"
              onClick={() => markAll.mutate()}
            >
              <Check aria-hidden="true" /> Mark all as read
            </Button>
          ) : undefined
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <section aria-label="Notifications" className={cn(card, "flex flex-col gap-5")}>
          <FilterChips
            label="Show"
            chips={chips}
            value={chip}
            onChange={(value) => change({ show: value, page: "" })}
          />
          {markAll.isError && (
            <Alert tone="danger" role="alert">
              {markAll.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          {list.isPending ? (
            <Skeleton className="h-80 rounded-xl" />
          ) : list.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load your notifications">
              {list.error.message}
            </Alert>
          ) : list.data.results.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {chip === "unread" ? "Nothing unread." : "No notifications here yet."}
            </p>
          ) : (
            <>
              {byDay(list.data.results, dayHeading).map((group) => (
                <div key={group.heading} className="flex flex-col gap-2">
                  <h2 className="px-4 font-sans text-micro font-bold tracking-[0.08em] text-muted uppercase">
                    {group.heading}
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <Item item={item} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {list.data.total_pages > 1 && (
                <Pagination
                  page={list.data.page}
                  pageSize={list.data.page_size}
                  count={list.data.count}
                  totalPages={list.data.total_pages}
                  noun="notifications"
                  onPageChange={(next) => change({ page: String(next) })}
                />
              )}
            </>
          )}
        </section>
        <Settings />
      </div>
    </>
  );
}

/** Notifications centre (07/03): everyone has one. */
export function NotificationsPage() {
  return <Notifications />;
}
