"use client";

import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { ago, longDate } from "@/lib/format";

import type { AnnouncementItem, CalendarItem, Lesson, Operation } from "./api";
import { calendarLine, dateTile, hm, lessonBadge } from "./widgets";

/** The dark band at the top of the admin, teacher and student dashboards. */
export function Hero({
  date,
  greeting,
  summary,
  actions,
}: {
  date: string;
  greeting: string;
  summary: string;
  actions: { label: string; href: string }[];
}) {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="overflow-hidden rounded-3xl bg-ink-deep text-on-dark"
    >
      <div className="flex flex-col gap-6 px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-sans text-eyebrow tracking-[0.12em] text-on-dark-muted uppercase">
            {longDate(date)}
          </p>
          <h1 id="welcome-heading" className="text-display-2xl text-white">
            {greeting}
          </h1>
          {summary && <p className="font-body text-lead">{summary}</p>}
        </div>
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {actions.map((action, index) => (
              <Button key={action.href} asChild variant={index === 0 ? "primary" : "outline"}>
                <Link href={action.href}>{action.label}</Link>
              </Button>
            ))}
          </div>
        )}
      </div>
      <KenteStripe size="sm" />
    </section>
  );
}

/** A white card with a title, an optional note or badge on the right, and its content. */
export function Panel({
  id,
  title,
  aside,
  children,
  className,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6 sm:p-7",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="text-display-md text-ink">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-sans text-body-sm font-bold text-success underline underline-offset-2"
    >
      {children}
    </Link>
  );
}

export function ModuleBadge({ children }: { children: ReactNode }) {
  return <Badge tone="accent">{children}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="font-sans text-body-sm text-muted">{children}</p>;
}

/** A horizontal bar: green, or gold when it needs a look. */
export function Bar({ value, tone = "success" }: { value: number; tone?: "success" | "accent" }) {
  return (
    <span aria-hidden="true" className="block h-2.5 overflow-hidden rounded-full bg-surface-sunken">
      <span
        className={cn("block h-full rounded-full", tone === "success" ? "bg-success" : "bg-accent")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </span>
  );
}

function DateTile({ value }: { value: string }) {
  const tile = dateTile(value);
  return (
    <span
      aria-hidden="true"
      className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand text-white"
    >
      <span className="font-sans text-micro">{tile.month}</span>
      <span className="font-display text-display-md leading-none">{tile.day}</span>
    </span>
  );
}

/** "Coming up" and "School calendar": date tiles with what and where. */
export function CalendarList({ items }: { items: CalendarItem[] }) {
  if (items.length === 0) return <Empty>Nothing on the calendar in the next few weeks.</Empty>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => (
        <li
          key={`${item.kind}-${item.id}-${item.date}`}
          className="flex items-center gap-4 py-4 first:pt-0"
        >
          <DateTile value={item.date} />
          <div className="min-w-0 font-sans">
            <p className="text-body font-bold text-ink">{item.title}</p>
            <p className="text-body-sm text-ink-soft">
              <time dateTime={item.date}>{calendarLine(item)}</time>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The latest announcements: title, then who and when. */
export function AnnouncementList({ items }: { items: AnnouncementItem[] }) {
  const [now] = useState(() => new Date());
  if (items.length === 0) return <Empty>No announcements yet.</Empty>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 font-sans first:pt-0"
        >
          <Link href="/announcements" className="text-body font-bold text-ink hover:underline">
            {item.title}
          </Link>
          <span className="text-body-sm text-ink-soft">
            {[item.by, item.sent_at ? ago(item.sent_at, now) : ""].filter(Boolean).join(" · ")}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Today's lessons: time, subject and class (or teacher), room, and a state badge. */
export function LessonList({
  lessons,
  describe,
}: {
  lessons: Lesson[];
  describe: (lesson: Lesson) => string;
}) {
  if (lessons.length === 0) return <Empty>No lessons today.</Empty>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {lessons.map((lesson) => {
        const badge = lessonBadge(lesson.state);
        return (
          <li
            key={`${lesson.starts_at}-${lesson.subject}`}
            className="flex items-center gap-4 py-4 font-sans first:pt-0"
          >
            <time
              dateTime={hm(lesson.starts_at)}
              className="w-14 shrink-0 text-body font-bold text-ink tabular-nums"
            >
              {hm(lesson.starts_at)}
            </time>
            <div className="min-w-0 flex-1">
              <p className="text-body font-bold text-ink">{describe(lesson)}</p>
              {lesson.room && <p className="text-body-sm text-ink-soft">{lesson.room}</p>}
            </div>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </li>
        );
      })}
    </ul>
  );
}

const TONES: Record<Operation["tone"], string> = {
  ok: "border-l-success",
  attention: "border-l-accent",
  alert: "border-l-danger",
};

/** One small card per optional module the person runs (or, for a parent, their child's bus,
 * boarding and library books). Each opens its module. */
export function OperationTiles({ tiles, title }: { tiles: Operation[]; title: string }) {
  if (tiles.length === 0) return null;
  return (
    <section aria-labelledby="operations-heading" className="flex flex-col gap-3">
      <h2 id="operations-heading" className="font-sans text-label text-muted uppercase">
        {title}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => {
          const body = (
            <>
              <span className="font-sans text-caption font-bold text-muted uppercase">
                {tile.label}
              </span>
              <span className="font-display text-display-md text-ink tabular-nums">
                {tile.value}
              </span>
              {tile.detail && (
                <span className="font-sans text-body-sm text-ink-soft">{tile.detail}</span>
              )}
            </>
          );
          const classes = cn(
            "flex h-full flex-col gap-1 rounded-2xl border border-l-4 border-line bg-surface-raised p-5",
            TONES[tile.tone],
          );
          return (
            <li key={tile.key}>
              {tile.link ? (
                <Link href={tile.link} className={cn(classes, "hover:border-field")}>
                  {body}
                </Link>
              ) : (
                <div className={classes}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
