"use client";

import { Alert } from "@repo/ui/alert";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useAttendanceClasses } from "./api";
import { AttendanceFrame } from "./attendance-frame";
import { HistoryTable } from "./history-table";

/** A class's registers: when they were taken and what they counted. */
export function HistoryPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const classes = useAttendanceClasses();
  const list = classes.data?.results ?? [];
  const chosen =
    list.find((item) => item.id === params.get("class")) ??
    list.find((item) => item.is_class_teacher) ??
    list[0];
  const start = params.get("start") ?? "";
  const end = params.get("end") ?? "";

  function change(next: Record<string, string>) {
    const query = new URLSearchParams(params.toString());
    if (chosen && !query.get("class")) query.set("class", chosen.id);
    for (const [key, value] of Object.entries(next)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    router.replace(`${pathname}?${query.toString()}`, { scroll: false });
  }

  return (
    <AttendanceFrame
      tab="history"
      eyebrow="Academics / Attendance / History"
      title="Register history"
      description={chosen?.name}
      classId={chosen?.id}
    >
      {classes.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : classes.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the classes">
          {classes.error.message}
        </Alert>
      ) : !chosen ? (
        <Alert tone="info">No classes to show.</Alert>
      ) : (
        <section
          aria-label="Registers"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="history-class" className="font-sans text-label text-muted">
                Class
              </label>
              <NativeSelect
                id="history-class"
                className="w-auto min-w-40"
                value={chosen.id}
                onChange={(event) => change({ class: event.target.value })}
              >
                {list.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="history-start" className="font-sans text-label text-muted">
                From
              </label>
              <Input
                id="history-start"
                type="date"
                className="w-auto"
                value={start}
                onChange={(event) => change({ start: event.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="history-end" className="font-sans text-label text-muted">
                To
              </label>
              <Input
                id="history-end"
                type="date"
                className="w-auto"
                value={end}
                onChange={(event) => change({ end: event.target.value })}
              />
            </div>
          </div>
          <HistoryTable classId={chosen.id} start={start || undefined} end={end || undefined} />
          <p className="font-sans text-caption text-muted">
            Up to 200 registers are shown. Choose dates to narrow them down.
          </p>
        </section>
      )}
    </AttendanceFrame>
  );
}
