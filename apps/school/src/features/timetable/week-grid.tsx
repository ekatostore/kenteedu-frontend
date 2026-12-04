"use client";

import { cn } from "@repo/ui/cn";
import type { DragEvent } from "react";

import type { Lesson, Period } from "./api";
import {
  isLessonPeriod,
  lessonsBySlot,
  periodLabel,
  slotKey,
  subjectTone,
  teacherShort,
  type Held,
} from "./timetable";

const DRAG_TYPE = "application/x-kente-lesson";

/** What a drag carries: a lesson on the grid, or an unscheduled one. */
export function setDragData(event: DragEvent, held: Held) {
  event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(held));
  event.dataTransfer.setData("text/plain", held.label);
  event.dataTransfer.effectAllowed = "move";
}

function readDrag(event: DragEvent): Held | null {
  try {
    const raw = event.dataTransfer.getData(DRAG_TYPE);
    return raw ? (JSON.parse(raw) as Held) : null;
  } catch {
    return null;
  }
}

export function WeekGrid({
  days,
  periods,
  kinds,
  lessons,
  conflicts,
  show,
  editing = false,
  held = null,
  onPick,
  onSlot,
  onDrop,
}: {
  days: { day: number; name: string }[];
  periods: Period[];
  kinds: { key: string; label: string }[];
  lessons: Lesson[];
  conflicts?: Map<number, string[]>;
  /** The second line on each lesson: its teacher (a class's week) or its class (a teacher's). */
  show: "teacher" | "class";
  editing?: boolean;
  held?: Held | null;
  onPick?: (lesson: Lesson) => void;
  onSlot?: (day: number, period: string, occupant: Lesson | undefined) => void;
  onDrop?: (held: Held, day: number, period: string, occupant: Lesson | undefined) => void;
}) {
  const bySlot = lessonsBySlot(lessons);
  const columns = days.length;

  return (
    <div className="relative -mx-2 overflow-x-auto print:overflow-visible">
      <table
        className="w-full border-separate border-spacing-2 font-sans"
        style={{ minWidth: `${6 + columns * 9}rem` }}
      >
        <caption className="sr-only">
          {editing
            ? "The week. Pick up a lesson, then choose a slot to place it or move it."
            : "The week"}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-20 text-left text-caption font-normal text-muted">
              <span className="sr-only">Time</span>
            </th>
            {days.map((day) => (
              <th
                key={day.day}
                scope="col"
                className="pb-1 text-center text-body-sm font-bold text-ink-soft"
              >
                {day.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((period) => {
            if (!isLessonPeriod(period)) {
              const label = periodLabel(period, kinds);
              return (
                <tr key={period.id}>
                  <th
                    scope="row"
                    className="pe-2 text-left align-middle text-caption font-normal text-ink-soft"
                  >
                    {period.starts_at}
                  </th>
                  <td
                    colSpan={columns}
                    className="rounded-lg bg-[repeating-linear-gradient(135deg,var(--color-surface-sunken)_0_8px,transparent_8px_16px)] py-2 text-center text-caption font-bold text-ink-soft"
                  >
                    {label}
                  </td>
                </tr>
              );
            }
            return (
              <tr key={period.id}>
                <th
                  scope="row"
                  className="pe-2 text-left align-top text-caption font-normal text-ink-soft"
                >
                  <span className="block pt-2">{period.starts_at}</span>
                </th>
                {days.map((day) => {
                  const occupant = bySlot.get(slotKey(day.day, period.id));
                  const where = `${day.name} ${period.starts_at}`;
                  const problems = occupant ? conflicts?.get(occupant.id) : undefined;
                  const isHeld = held?.kind === "lesson" && occupant?.id === held.lesson;
                  const target =
                    editing && held !== null && !isHeld && !(held.kind === "new" && occupant);
                  const dropProps = editing
                    ? {
                        onDragOver: (event: DragEvent) => event.preventDefault(),
                        onDrop: (event: DragEvent) => {
                          event.preventDefault();
                          const dragged = readDrag(event);
                          if (dragged) onDrop?.(dragged, day.day, period.id, occupant);
                        },
                      }
                    : {};

                  if (!occupant) {
                    return (
                      <td key={day.day} className="h-16 p-0 align-top" {...dropProps}>
                        {editing ? (
                          <button
                            type="button"
                            disabled={!target}
                            onClick={() => onSlot?.(day.day, period.id, undefined)}
                            className={cn(
                              "flex h-16 w-full items-center justify-center rounded-lg border-2 border-dashed text-caption",
                              target
                                ? "border-success text-success hover:bg-success-soft"
                                : "border-line text-transparent",
                            )}
                          >
                            {target ? "Place here" : ""}
                            <span className="sr-only">
                              {target ? ` ${where}` : `Free: ${where}`}
                            </span>
                          </button>
                        ) : (
                          <div className="h-16 rounded-lg border border-dashed border-line">
                            <span className="sr-only">{`Free: ${where}`}</span>
                          </div>
                        )}
                      </td>
                    );
                  }

                  const second =
                    show === "teacher"
                      ? teacherShort(occupant)
                      : (occupant.school_class?.name ?? "");
                  const body = (
                    <>
                      <span className="block truncate text-body-sm font-bold">
                        {occupant.subject.name}
                      </span>
                      <span className="block truncate text-caption opacity-80">
                        {second}
                        {occupant.room ? ` · ${occupant.room}` : ""}
                      </span>
                      {problems && (
                        <span className="sr-only">{` Problem: ${problems.join(" ")}`}</span>
                      )}
                    </>
                  );
                  const tone = cn(
                    "block h-16 w-full rounded-lg px-3 py-2 text-left",
                    subjectTone(occupant.subject.id),
                    problems && "ring-2 ring-danger",
                    isHeld && "ring-2 ring-ink ring-offset-2",
                  );
                  return (
                    <td key={day.day} className="h-16 p-0 align-top" {...dropProps}>
                      {editing ? (
                        <button
                          type="button"
                          draggable
                          onDragStart={(event) =>
                            setDragData(event, {
                              kind: "lesson",
                              lesson: occupant.id,
                              label: occupant.subject.name,
                            })
                          }
                          onClick={() =>
                            held && !isHeld
                              ? onSlot?.(day.day, period.id, occupant)
                              : onPick?.(occupant)
                          }
                          className={cn(tone, "cursor-grab active:cursor-grabbing")}
                          aria-pressed={isHeld}
                          title={problems?.join(" ")}
                        >
                          {body}
                          <span className="sr-only">
                            {held && !isHeld
                              ? ` Swap here: ${where}`
                              : ` ${where}. Pick up to move.`}
                          </span>
                        </button>
                      ) : (
                        <div className={tone} title={problems?.join(" ")}>
                          {body}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
