"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Skeleton } from "@repo/ui/skeleton";
import Link from "next/link";

import { useSession } from "@/features/auth/session";
import { longDate } from "@/lib/format";

import { useHistory } from "./api";
import { percent } from "./attendance";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

/** A class's registers, newest first (History; the class page's Attendance tab). */
export function HistoryTable({
  classId,
  start,
  end,
}: {
  classId: string;
  start?: string;
  end?: string;
}) {
  const { can } = useSession();
  const history = useHistory({ school_class: classId, start, end });
  if (history.isPending) return <Skeleton className="h-64 rounded-xl" />;
  if (history.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the registers">
        {history.error.message}
      </Alert>
    );
  }
  const rows = [...history.data.results].sort(
    (a, b) => b.date.localeCompare(a.date) || a.session.localeCompare(b.session),
  );
  if (rows.length === 0)
    return <p className="py-6 text-center font-sans text-body-sm text-muted">No registers yet.</p>;
  const open = can("attendance", "create");
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-left font-sans">
        <caption className="sr-only">Registers</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            {["Date", "Status", "Present", "Absent", "Late", "Excused", "Rate", "Taken by"].map(
              (name) => (
                <th key={name} scope="col" className={th}>
                  {name}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const label = `${longDate(row.date)}${row.session !== "morning" ? " · afternoon" : ""}`;
            return (
              <tr key={row.id} className="border-b border-line last:border-0">
                <th scope="row" className={`${td} font-semibold`}>
                  {open ? (
                    <Link
                      href={`/attendance?class=${classId}&date=${row.date}${row.session !== "morning" ? `&session=${row.session}` : ""}`}
                      className="hover:underline"
                    >
                      {label}
                    </Link>
                  ) : (
                    label
                  )}
                </th>
                <td className={td}>
                  <Badge tone={row.status === "submitted" ? "success" : "warning"}>
                    {row.status === "submitted" ? "Submitted" : "Draft"}
                  </Badge>
                </td>
                <td className={td}>{row.counts.present}</td>
                <td className={td}>{row.counts.absent}</td>
                <td className={td}>{row.counts.late}</td>
                <td className={td}>{row.counts.excused}</td>
                <td className={`${td} font-bold`}>{percent(row.rate)}</td>
                <td className={`${td} text-ink-soft`}>{row.taken_by ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
