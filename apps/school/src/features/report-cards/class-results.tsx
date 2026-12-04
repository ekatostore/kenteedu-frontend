"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Skeleton } from "@repo/ui/skeleton";
import Link from "next/link";

import { useClassCards } from "./api";
import { notApprovedLine, remarksLine, score } from "./report-cards";

const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm";

/** A class's Results tab (06/09): this term's averages and positions from the report cards. */
export function ClassResults({ classId }: { classId: string }) {
  const list = useClassCards(classId);
  if (list.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (list.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load the results">
        {list.error.message}
      </Alert>
    );
  }
  const data = list.data;
  const open = (student: string) =>
    `/report-cards?${new URLSearchParams({ class: classId, student }).toString()}`;
  return (
    <section
      aria-label="Results"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="me-auto font-display text-title text-ink">{`${data.term.name} results`}</h2>
        <Badge tone="neutral">{`Class average ${score(data.class_average)}`}</Badge>
        <Badge tone={data.remarks_done === data.students ? "success" : "warning"}>
          {remarksLine(data)}
        </Badge>
        <Badge tone={data.students > 0 && data.published === data.students ? "success" : "neutral"}>
          {data.students > 0 && data.published === data.students ? "Published" : "Not published"}
        </Badge>
      </div>
      {!data.all_approved && data.not_approved.length > 0 && (
        <Alert tone="warning">{`Not approved yet: ${notApprovedLine(data.not_approved)}. These results can still change.`}</Alert>
      )}
      {data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">No students this term.</p>
      ) : (
        <div className="relative -mx-3 overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left font-sans">
            <caption className="sr-only">{`${data.term.name} results by student`}</caption>
            <thead>
              <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                {["Student", "Average", "Position", "Remark"].map((name) => (
                  <th key={name} scope="col" className={th}>
                    {name}
                  </th>
                ))}
                <th scope="col" className={th}>
                  <span className="sr-only">Report card</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((row) => (
                <tr key={row.student.id} className="border-b border-line last:border-0">
                  <th scope="row" className={`${td} font-bold text-ink`}>
                    {row.student.full_name}
                    {row.student.admission_number && (
                      <span className="block text-caption font-normal text-muted">
                        {row.student.admission_number}
                      </span>
                    )}
                  </th>
                  <td className={`${td} text-ink tabular-nums`}>{score(row.average)}</td>
                  <td className={`${td} text-ink`}>{row.position ?? "—"}</td>
                  <td className={td}>
                    <Badge tone={row.remark_done ? "success" : "neutral"}>
                      {row.remark_done ? "Written" : "Not yet"}
                    </Badge>
                  </td>
                  <td className={`${td} text-right`}>
                    <Link
                      href={open(row.student.id)}
                      className="font-bold text-success underline-offset-2 hover:underline"
                    >
                      Report card<span className="sr-only">{` for ${row.student.full_name}`}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
