"use client";

import { StatCard } from "@repo/ui/stat-card";

import { count, dayMonth } from "@/lib/format";

import type { TeacherDashboard as Data } from "./api";
import { AnnouncementList, Bar, Empty, Hero, LessonList, Panel } from "./parts";
import { actionLink, share } from "./widgets";

function Figures({ data }: { data: Data }) {
  const {
    my_students: mine,
    present_in_my_class: present,
    to_grade: grade,
    remarks_due: remarks,
  } = data.widgets;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="My students"
        value={count(mine.count)}
        detail={mine.classes === 1 ? "1 class" : `${mine.classes} classes`}
        bar="green"
      />
      {present && (
        <StatCard
          label="Present in my class"
          value={
            present.status === "submitted" && present.present !== null
              ? `${present.present} / ${present.students}`
              : "—"
          }
          detail={
            present.status === "submitted"
              ? `${present.class_name} today`
              : `${present.class_name}: register not taken yet`
          }
          bar="gold"
        />
      )}
      {grade && (
        <StatCard
          label="To grade"
          value={count(grade.count)}
          detail={
            grade.assessment
              ? [grade.assessment, grade.class_name].filter(Boolean).join(" · ")
              : "All scores are in"
          }
          bar="red"
        />
      )}
      {remarks && (
        <StatCard
          label="Remarks due"
          value={count(remarks.count)}
          detail={`Report cards · ${dayMonth(remarks.due_on)}`}
          bar="ink"
        />
      )}
    </div>
  );
}

/** 04/03: staff who see their own classes. */
export function TeacherDashboard({ data }: { data: Data }) {
  const { widgets } = data;
  const actions = data.actions
    .map((action) => actionLink(action.key, action.class))
    .filter((action): action is { label: string; href: string } => action !== null);
  const weekday = new Date(`${data.date}T12:00:00`).toLocaleDateString("en-GH", {
    weekday: "long",
  });
  return (
    <div className="flex flex-col gap-6">
      <Hero date={data.date} greeting={data.greeting} summary={data.summary} actions={actions} />
      <Figures data={data} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          id="lessons-heading"
          title="Today’s lessons"
          aside={<span className="font-sans text-body text-muted">{weekday}</span>}
        >
          <LessonList
            lessons={widgets.todays_lessons}
            describe={(lesson) =>
              [lesson.subject, lesson.school_class?.name].filter(Boolean).join(" · ")
            }
          />
        </Panel>
        {widgets.grading_progress && (
          <Panel id="grading-heading" title="Grading progress">
            {widgets.grading_progress.length === 0 ? (
              <Empty>No assessments this term yet.</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {widgets.grading_progress.map((row) => (
                  <li
                    key={`${row.assessment.id}-${row.school_class.id}-${row.subject.id}`}
                    className="flex flex-col gap-2 py-4 font-sans first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-body-sm font-bold text-ink">
                        {`${row.assessment.name} · ${row.school_class.name}`}
                      </span>
                      <span className="text-body-sm text-ink-soft">{`${row.scored} of ${row.students} scored`}</span>
                    </div>
                    <Bar value={share(row.scored, row.students)} tone="accent" />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel id="my-classes-heading" title="My classes">
          {widgets.my_classes.length === 0 ? (
            <Empty>You don’t lead or teach a class this term yet.</Empty>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {widgets.my_classes.map((item) => (
                <li key={item.id}>
                  <div className="flex h-full flex-col gap-1 rounded-xl border border-line bg-surface-subtle p-5 font-sans">
                    <span className="font-display text-display-md text-ink">{item.name}</span>
                    <span className="text-body-sm text-ink-soft">{`${item.students} students · ${item.role}`}</span>
                    {item.average !== null && (
                      <span className="text-body-sm font-bold text-success">{`Avg ${item.average}%`}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {widgets.announcements && (
          <Panel id="announcements-heading" title="Announcements">
            <AnnouncementList items={widgets.announcements} />
          </Panel>
        )}
      </div>
    </div>
  );
}
