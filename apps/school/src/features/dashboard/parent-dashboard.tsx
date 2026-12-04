"use client";

import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { StatCard } from "@repo/ui/stat-card";
import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ago, cedis, dayMonth, toAmount } from "@/lib/format";

import type { ParentDashboard as Data, Results } from "./api";
import { Bar, CalendarList, Empty, ModuleBadge, OperationTiles, Panel, PanelLink } from "./parts";
import { ordinalPosition, percent, share } from "./widgets";

/** A score out of its weight: "27/30". */
function outOf(value: number | null, weight: number): string {
  if (value === null) return "—";
  return `${Number.isInteger(value) ? value : value.toFixed(1)}/${weight}`;
}

export function ResultsTable({ results, name }: { results: Results; name: string }) {
  return (
    <Panel
      id="results-heading"
      title={`${results.term.name} results · ${name}`}
      aside={<PanelLink href="/report-cards">Full report</PanelLink>}
    >
      <div className="relative -mx-3 overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-left font-sans text-body-sm">
          <caption className="sr-only">{`${name}’s results by subject`}</caption>
          <thead>
            <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
              <th scope="col" className="px-3 py-3 font-bold">
                Subject
              </th>
              <th scope="col" className="px-3 py-3 text-right font-bold">
                Class score
              </th>
              <th scope="col" className="px-3 py-3 text-right font-bold">
                Exam
              </th>
              <th scope="col" className="px-3 py-3 text-right font-bold">
                Grade
              </th>
            </tr>
          </thead>
          <tbody>
            {results.subjects.map((row) => (
              <tr key={row.subject} className="border-b border-line last:border-0">
                <th scope="row" className="px-3 py-3.5 font-bold text-ink">
                  {row.subject}
                </th>
                <td className="px-3 py-3.5 text-right text-ink-soft tabular-nums">
                  {outOf(row.class_score, results.weights.class)}
                </td>
                <td className="px-3 py-3.5 text-right text-ink-soft tabular-nums">
                  {outOf(row.exam, results.weights.exam)}
                </td>
                <td className="px-3 py-3.5 text-right">
                  {row.grade ? <Badge tone="success">{row.grade}</Badge> : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/** 04/04: a parent's children, one at a time. */
export function ParentDashboard({ data, onChild }: { data: Data; onChild: (id: string) => void }) {
  const { widgets } = data;
  const [now] = useState(() => new Date());
  const child = data.children.find((item) => item.selected) ?? data.children[0];
  const first = child?.full_name.split(" ")[0] ?? "";
  const fees = widgets.fees;
  const nextEvent = widgets.calendar[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-display-2xl text-ink">{data.greeting}</h1>
        <p className="font-body text-lead text-ink-soft">{data.summary}</p>
      </div>

      {data.children.length === 0 ? (
        <Empty>No children are linked to your account yet. Ask the school office.</Empty>
      ) : data.children.length === 1 && child ? (
        <div className="flex min-h-14 items-center gap-3 self-start rounded-2xl border border-line bg-surface-raised px-4 py-2 font-sans">
          <Avatar name={child.full_name} colorKey={child.id} />
          <span className="flex flex-col">
            <span className="text-body font-bold text-ink">{child.full_name}</span>
            {child.class_name && (
              <span className="text-caption text-muted">{child.class_name}</span>
            )}
          </span>
        </div>
      ) : (
        data.children.length > 1 && (
          <div role="group" aria-label="Choose a child" className="flex flex-wrap gap-3">
            {data.children.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.selected}
                onClick={() => onChild(item.id)}
                className={cn(
                  "hover-tint flex min-h-14 items-center gap-3 rounded-2xl border bg-surface-raised px-4 py-2 text-left font-sans focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-success",
                  item.selected ? "border-2 border-success" : "border-line",
                )}
              >
                <Avatar name={item.full_name} colorKey={item.id} />
                <span className="flex flex-col">
                  <span className="text-body font-bold text-ink">{item.full_name}</span>
                  <span className="text-caption text-muted">{item.class_name}</span>
                </span>
              </button>
            ))}
          </div>
        )
      )}

      {child && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {widgets.attendance && (
            <StatCard
              label="Attendance this term"
              value={percent(widgets.attendance.rate)}
              detail={
                widgets.attendance.days_absent === null
                  ? undefined
                  : widgets.attendance.days_absent === 1
                    ? "1 day absent"
                    : `${widgets.attendance.days_absent} days absent`
              }
              bar="green"
            />
          )}
          {widgets.results && (
            <StatCard
              label={`${widgets.results.term.name} average`}
              value={widgets.results.average === null ? "—" : widgets.results.average.toFixed(1)}
              detail={ordinalPosition(widgets.results.position) ?? undefined}
              bar="gold"
            />
          )}
          {fees && (
            <StatCard
              label="Fees balance"
              value={cedis(fees.balance)}
              detail={fees.due_on ? `Due ${dayMonth(fees.due_on)}` : fees.number}
              bar="red"
            />
          )}
          {nextEvent && (
            <StatCard
              label="Next on the calendar"
              value={dayMonth(nextEvent.date)}
              detail={nextEvent.title}
              bar="ink"
            />
          )}
        </div>
      )}

      {child && <OperationTiles tiles={widgets.operations} title={`Today · ${first}`} />}

      {child && (widgets.results || fees) && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {widgets.results ? (
            <ResultsTable results={widgets.results} name={first} />
          ) : (
            <Panel id="results-heading" title={`Results · ${first}`}>
              <Empty>Results show here once the school publishes report cards.</Empty>
            </Panel>
          )}
          {fees && (
            <Panel
              id="fees-heading"
              title="School fees"
              aside={<ModuleBadge>Fees module</ModuleBadge>}
            >
              <p className="font-display text-display-xl text-ink tabular-nums">
                {cedis(fees.balance)}
              </p>
              <p className="font-sans text-body-sm text-ink-soft">
                {toAmount(fees.balance) > 0
                  ? `Balance${fees.due_on ? ` due by ${dayMonth(fees.due_on)}` : ""} · ${cedis(fees.paid)} of ${cedis(fees.total)} paid`
                  : `Paid in full · ${cedis(fees.total)}`}
              </p>
              <Bar value={share(toAmount(fees.paid), toAmount(fees.total))} tone="accent" />
              <div>
                <Button asChild variant="outline">
                  <Link href="/fees">View invoice</Link>
                </Button>
              </div>
            </Panel>
          )}
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel id="calendar-heading" title="School calendar">
          <CalendarList items={widgets.calendar} />
        </Panel>
        {widgets.latest_message !== undefined && (
          <Panel
            id="messages-heading"
            title="Messages from school"
            aside={<ModuleBadge>Messaging module</ModuleBadge>}
          >
            {widgets.latest_message ? (
              <div className="flex flex-col gap-4 font-sans">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={widgets.latest_message.from} />
                    <span className="flex flex-col">
                      <span className="text-body font-bold text-ink">
                        {widgets.latest_message.from}
                      </span>
                      <span className="text-caption text-muted">
                        {widgets.latest_message.from_role}
                      </span>
                    </span>
                  </div>
                  {widgets.latest_message.at && (
                    <span className="text-body-sm text-ink-soft">
                      {ago(widgets.latest_message.at, now)}
                    </span>
                  )}
                </div>
                <p className="font-body text-body text-ink">{widgets.latest_message.body}</p>
                <div>
                  <Button asChild variant="outline">
                    <Link
                      href={`/messages?conversation=${encodeURIComponent(widgets.latest_message.conversation)}`}
                    >
                      <MessageSquare aria-hidden="true" /> Reply
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <Empty>No messages yet.</Empty>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}
