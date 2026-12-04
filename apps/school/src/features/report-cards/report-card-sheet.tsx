"use client";

import { cn } from "@repo/ui/cn";
import { KenteStripe } from "@repo/ui/kente-stripe";

import { SchoolMark } from "@/features/school/school-mark";
import { useSchoolBrand } from "@/features/school/api";
import { parseDay } from "@/lib/format";

import type { Card } from "./api";
import { gradingLine, score } from "./report-cards";

const LOCALE = "en-GB";

function fullDate(value: string): string {
  if (!value) return "—";
  const date = parseDay(value);
  return `${date.getDate()} ${date.toLocaleDateString(LOCALE, { month: "short" })} ${date.getFullYear()}`;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-micro tracking-[0.08em] text-muted uppercase">{label}</dt>
      <dd className="text-body-sm font-bold text-ink">{value || "—"}</dd>
    </div>
  );
}

function Box({
  label,
  children,
  className,
}: {
  label: string;
  children: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-sm border border-line px-4 py-3", className)}>
      <p className="text-micro tracking-[0.08em] text-muted uppercase">{label}</p>
      <p className="mt-1 text-body-sm text-ink">{children || "—"}</p>
    </div>
  );
}

/** The printed report card (06/08), drawn from the API's card. */
export function ReportCardSheet({
  card,
  showDraftMarks = false,
}: {
  card: Card;
  showDraftMarks?: boolean;
}) {
  const brand = useSchoolBrand();
  const school = card.school.name || brand.data?.name || "";
  const positions = card.subjects.some((subject) => subject.position !== null);
  const contact = [card.school.address, card.school.phone].filter(Boolean).join(" · ");
  return (
    <article
      aria-label={`Report card for ${card.student.full_name}, ${card.term.name}`}
      className="mx-auto w-full max-w-[66rem] overflow-hidden bg-surface-raised font-sans shadow-lg print:max-w-none print:shadow-none"
    >
      <KenteStripe size="md" />
      <div className="flex flex-col gap-6 px-5 py-8 sm:px-12 sm:py-10">
        <header className="flex flex-col gap-4 border-b-2 border-brand pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <SchoolMark
              name={school}
              initial={brand.data?.initial}
              logoUrl={brand.data?.logo_url}
              size="lg"
            />
            <div className="flex min-w-0 flex-col">
              <h2 className="font-display text-display-md text-ink">{school}</h2>
              {contact && <p className="text-body-sm text-ink-soft">{contact}</p>}
              {card.school.motto && (
                <p className="text-body-sm text-ink-soft italic">{card.school.motto}</p>
              )}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="font-display text-title font-bold text-ink">Terminal Report</p>
            <p className="text-body-sm text-ink-soft">
              {[card.term.name, card.term.year].filter(Boolean).join(" · ")}
            </p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          <Detail label="Name" value={card.student.full_name} />
          <Detail label="Admission no." value={card.student.admission_number} />
          <Detail label="Class" value={card.school_class.name} />
          {card.position !== null && <Detail label="Position in class" value={card.position} />}
          <Detail label="Overall average" value={score(card.average)} />
          {card.attendance && <Detail label="Attendance" value={card.attendance.label} />}
          {card.student.house && <Detail label="House" value={card.student.house} />}
          <Detail label="Next term begins" value={fullDate(card.next_term_begins)} />
          <Detail label="Promoted to" value={card.remarks.promoted_to} />
        </dl>

        {card.subjects.length === 0 ? (
          <p className="rounded-sm border border-line px-4 py-6 text-center text-body-sm text-muted">
            No subject results this term yet.
          </p>
        ) : (
          <div className="relative -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[40rem] border-collapse border border-line text-left text-body-sm">
              <caption className="sr-only">Results by subject</caption>
              <thead className="bg-brand text-on-dark">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-bold">
                    Subject
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-center font-bold"
                  >{`Class (${card.weights.class})`}</th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-center font-bold"
                  >{`Exam (${card.weights.exam})`}</th>
                  <th scope="col" className="px-3 py-2.5 text-center font-bold">
                    Total
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-bold">
                    Grade
                  </th>
                  {positions && (
                    <th scope="col" className="px-3 py-2.5 text-center font-bold">
                      Position
                    </th>
                  )}
                  <th scope="col" className="px-3 py-2.5 font-bold">
                    Remark
                  </th>
                </tr>
              </thead>
              <tbody>
                {card.subjects.map((row) => (
                  <tr key={row.subject.id} className="border-t border-line">
                    <th scope="row" className="px-3 py-2.5 font-normal text-ink">
                      {row.subject.name}
                      {showDraftMarks && !row.approved && (
                        <span className="ms-2 rounded-full bg-warning-soft px-2 py-0.5 text-caption font-bold text-warning-ink print:hidden">
                          Not approved
                        </span>
                      )}
                    </th>
                    <td className="border-l border-line px-3 py-2.5 text-center tabular-nums">
                      {score(row.class_part)}
                    </td>
                    <td className="border-l border-line px-3 py-2.5 text-center tabular-nums">
                      {score(row.exam_part)}
                    </td>
                    <td className="border-l border-line px-3 py-2.5 text-center font-bold tabular-nums">
                      {score(row.total)}
                    </td>
                    <td className="border-l border-line px-3 py-2.5 text-center font-bold">
                      {row.grade ?? "—"}
                    </td>
                    {positions && (
                      <td className="border-l border-line px-3 py-2.5 text-center">
                        {row.position ?? "—"}
                      </td>
                    )}
                    <td className="border-l border-line px-3 py-2.5">{row.remark || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Box label="Conduct & attitude">{card.remarks.conduct}</Box>
          <Box label="Interests">{card.remarks.interests}</Box>
          <Box label="Class teacher’s remark" className="sm:col-span-2">
            {card.remarks.class_teacher_remark}
          </Box>
          {card.remarks.head_remark && (
            <Box
              label={`${card.signatures.head_title || "Head"}’s remark`}
              className="sm:col-span-2"
            >
              {card.remarks.head_remark}
            </Box>
          )}
        </div>

        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <p className="border-t border-ink pt-2 text-body-sm text-ink-soft">
            {["Class teacher", card.signatures.class_teacher].filter(Boolean).join(" · ")}
          </p>
          <p className="border-t border-ink pt-2 text-body-sm text-ink-soft">
            {[card.signatures.head_title || "Head of school", card.signatures.head_name]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        {card.grading_key.length > 0 && (
          <p className="text-caption text-muted">Grading: {gradingLine(card.grading_key)}</p>
        )}
        {card.school.footer && <p className="text-caption text-muted">{card.school.footer}</p>}
      </div>
    </article>
  );
}
