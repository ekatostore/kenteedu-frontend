"use client";

import { StatCard } from "@repo/ui/stat-card";

import { dayMonth } from "@/lib/format";

import type { StudentDashboard as Data } from "./api";
import { ResultsTable } from "./parent-dashboard";
import { AnnouncementList, CalendarList, Empty, Hero, LessonList, Panel } from "./parts";
import { hm, ordinalPosition, percent } from "./widgets";

/** 04/05: a student's own day. */
export function StudentDashboard({ data }: { data: Data }) {
  const { widgets } = data;
  const first = data.greeting.replace(/^Hi\s+/, "").replace(/!$/, "");
  const nextExam = widgets.upcoming_exams[0];
  const weekday = new Date(`${data.date}T12:00:00`).toLocaleDateString("en-GH", {
    weekday: "long",
  });
  const actions = [
    { label: "My timetable", href: "/timetable" },
    { label: "My results", href: "/report-cards" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <Hero date={data.date} greeting={data.greeting} summary={data.summary} actions={actions} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {widgets.attendance && (
          <StatCard
            label="Attendance"
            value={percent(widgets.attendance.rate)}
            detail="This term"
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
        <StatCard
          label="Next exam"
          value={nextExam ? dayMonth(nextExam.date) : "—"}
          detail={nextExam ? nextExam.subject : "None coming up"}
          bar="red"
        />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          id="today-heading"
          title="Today"
          aside={
            <span className="font-sans text-body text-muted">
              {[weekday, data.class_name].filter(Boolean).join(" · ")}
            </span>
          }
        >
          <LessonList
            lessons={widgets.today}
            describe={(lesson) => [lesson.subject, lesson.teacher].filter(Boolean).join(" · ")}
          />
        </Panel>
        <Panel id="exams-heading" title="Upcoming exams">
          {widgets.upcoming_exams.length === 0 ? (
            <Empty>No exam papers coming up.</Empty>
          ) : (
            <CalendarList
              items={widgets.upcoming_exams.map((paper) => ({
                kind: "paper",
                id: `${paper.assessment}-${paper.subject}`,
                title: paper.subject,
                date: paper.date,
                time: null,
                location: [hm(paper.starts_at), paper.venue].filter(Boolean).join(" · "),
                detail: paper.assessment,
                audience: "",
              }))}
            />
          )}
        </Panel>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {widgets.results && <ResultsTable results={widgets.results} name={first} />}
        {widgets.announcements && (
          <Panel id="announcements-heading" title="Announcements">
            <AnnouncementList items={widgets.announcements} />
          </Panel>
        )}
      </div>
    </div>
  );
}
