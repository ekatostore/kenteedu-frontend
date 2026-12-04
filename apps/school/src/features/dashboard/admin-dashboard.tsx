"use client";

import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { StatCard } from "@repo/ui/stat-card";
import { Check } from "lucide-react";
import Link from "next/link";

import { cedis, cedisCompact, count } from "@/lib/format";

import type { AdminDashboard as Data } from "./api";
import {
  Bar,
  CalendarList,
  Empty,
  Hero,
  ModuleBadge,
  OperationTiles,
  Panel,
  PanelLink,
} from "./parts";
import { actionLink, ATTENDANCE_TARGET, percent } from "./widgets";

const TASK_TONE = {
  done: "success",
  in_progress: "warning",
  not_started: "neutral",
  attention: "danger",
} as const;

function Figures({ data }: { data: Data }) {
  const { students, present_today: present, staff, fees, classes } = data.widgets;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Students"
        value={count(students.count)}
        detail={
          students.new_this_term > 0
            ? `+${count(students.new_this_term)} this term`
            : "No new admissions this term"
        }
        bar="green"
      />
      <StatCard
        label="Present today"
        value={percent(present.rate)}
        detail={
          present.marked > 0
            ? `${count(present.absent)} absent · ${count(present.late)} late`
            : "No registers taken yet"
        }
        bar="gold"
      />
      {fees ? (
        <StatCard
          label="Fees collected"
          value={cedisCompact(fees.collected)}
          detail={`${percent(fees.rate)} of target · Fees`}
          bar="red"
        />
      ) : classes ? (
        <StatCard
          label="Classes"
          value={count(classes.count)}
          detail={`${count(classes.grade_levels)} grade levels`}
          bar="red"
        />
      ) : null}
      <StatCard
        label="Teachers & staff"
        value={count(staff.count)}
        detail={staff.on_leave > 0 ? `${count(staff.on_leave)} on leave` : "Nobody on leave"}
        bar="ink"
      />
    </div>
  );
}

function AttendanceByLevel({
  rows,
}: {
  rows: NonNullable<Data["widgets"]["attendance_by_stage"]>;
}) {
  return (
    <Panel
      id="attendance-level-heading"
      title="Attendance by level"
      aside={<span className="font-sans text-body text-muted">This week</span>}
    >
      {rows.length === 0 ? (
        <Empty>No registers submitted this week yet.</Empty>
      ) : (
        <dl className="flex flex-col gap-4">
          {rows.map((row) => (
            <div
              key={row.stage}
              className="grid grid-cols-[9rem_minmax(0,1fr)_3.5rem] items-center gap-4 font-sans"
            >
              <dt className="text-body-sm font-semibold text-ink">{row.stage}</dt>
              <dd className="contents">
                <Bar
                  value={row.rate ?? 0}
                  tone={(row.rate ?? 0) < ATTENDANCE_TARGET ? "accent" : "success"}
                />
                <span className="text-right text-body-sm font-bold text-ink tabular-nums">
                  {percent(row.rate)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  );
}

function FeeCollection({ fees }: { fees: NonNullable<Data["widgets"]["fees"]> }) {
  return (
    <Panel id="fees-heading" title="Fee collection" aside={<ModuleBadge>Fees module</ModuleBadge>}>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-display-xl text-ink tabular-nums">
          {cedis(fees.collected)}
        </span>
        <span className="font-sans text-body text-muted">{`of ${cedisCompact(fees.expected)}`}</span>
      </p>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Bar value={fees.rate ?? 0} tone="accent" />
        </div>
        <span className="font-sans text-body font-bold text-ink tabular-nums">
          {percent(fees.rate)}
        </span>
      </div>
      <dl className="grid grid-cols-3 gap-4 font-sans">
        <div>
          <dt className="text-body-sm text-muted">Paid in full</dt>
          <dd className="font-bold text-ink">{`${count(fees.paid_in_full)} students`}</dd>
        </div>
        <div>
          <dt className="text-body-sm text-muted">Part paid</dt>
          <dd className="font-bold text-ink">{count(fees.part_paid)}</dd>
        </div>
        <div>
          <dt className="text-body-sm text-muted">Not paid</dt>
          <dd className="font-bold text-ink">{count(fees.not_paid)}</dd>
        </div>
      </dl>
    </Panel>
  );
}

function RecentAdmissions({ rows }: { rows: NonNullable<Data["widgets"]["recent_admissions"]> }) {
  return (
    <Panel
      id="admissions-heading"
      title="Recent admissions"
      aside={<PanelLink href="/students">View all</PanelLink>}
    >
      {rows.length === 0 ? (
        <Empty>No students yet.</Empty>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left font-sans text-body-sm">
            <caption className="sr-only">The newest students</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                {["Student", "Class", "Guardian", "Status"].map((name) => (
                  <th key={name} scope="col" className="px-3 py-3 font-bold">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line last:border-0">
                  <td className="px-3 py-3.5">
                    <Link
                      href={`/students/${row.id}`}
                      className="flex items-center gap-3 hover:underline"
                    >
                      <Avatar name={row.full_name} colorKey={row.id} />
                      <span className="min-w-0">
                        <span className="block font-bold text-ink">{row.full_name}</span>
                        <span className="block text-caption text-muted">
                          {row.admission_number}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3.5 text-ink-soft">{row.class_name || "—"}</td>
                  <td className="px-3 py-3.5 text-ink-soft">{row.guardian || "—"}</td>
                  <td className="px-3 py-3.5">
                    <Badge tone={row.status === "active" ? "success" : "neutral"}>
                      {row.status_label || row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function AcademicTasks({ tasks }: { tasks: NonNullable<Data["widgets"]["academic_tasks"]> }) {
  return (
    <Panel id="tasks-heading" title="Academic tasks">
      <ul className="flex flex-col divide-y divide-line">
        {tasks.map((task) => (
          <li
            key={task.key}
            className="flex items-center justify-between gap-4 py-4 font-sans first:pt-0"
          >
            <span className="text-body font-bold text-ink">{task.label}</span>
            <Badge tone={TASK_TONE[task.state as keyof typeof TASK_TONE] ?? "neutral"}>
              {task.badge}
            </Badge>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function OptionalModules({
  modules,
}: {
  modules: NonNullable<Data["widgets"]["optional_modules"]>;
}) {
  return (
    <Panel
      id="add-more-heading"
      title="Add more when ready"
      aside={<PanelLink href="/settings/modules">Manage modules</PanelLink>}
    >
      <p className="font-sans text-body-sm text-ink-soft">
        Your school runs on the core modules. Turn on fees, messaging and more in Settings →
        Modules.
      </p>
      <ul className="flex flex-wrap gap-2">
        {modules.map((module) => (
          <li
            key={module.key}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 font-sans text-label text-ink-soft"
          >
            {module.on && <Check aria-hidden="true" className="size-4 text-success" />}
            {module.on ? `${module.label} (on)` : module.label}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** 04/01 and 04/02: staff who see the whole school. */
export function AdminDashboard({ data }: { data: Data }) {
  const { widgets } = data;
  const actions = data.actions
    .map((key) => actionLink(key))
    .filter((action): action is { label: string; href: string } => action !== null);
  return (
    <div className="flex flex-col gap-6">
      <Hero
        date={data.date}
        greeting={data.greeting}
        summary={data.campus ? `${data.campus}: ${data.summary}` : data.summary}
        actions={actions}
      />
      <Figures data={data} />
      <OperationTiles tiles={widgets.operations} title="Around the school" />
      {(widgets.attendance_by_stage || widgets.fees || widgets.academic_tasks) && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {widgets.attendance_by_stage && <AttendanceByLevel rows={widgets.attendance_by_stage} />}
          {widgets.fees && <FeeCollection fees={widgets.fees} />}
          {!widgets.fees && widgets.academic_tasks && (
            <AcademicTasks tasks={widgets.academic_tasks} />
          )}
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {widgets.recent_admissions && <RecentAdmissions rows={widgets.recent_admissions} />}
        <Panel id="coming-up-heading" title="Coming up">
          <CalendarList items={widgets.coming_up} />
        </Panel>
      </div>
      {widgets.optional_modules && <OptionalModules modules={widgets.optional_modules} />}
    </div>
  );
}
