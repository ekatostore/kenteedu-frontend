"use client";

import { useAttendanceClasses } from "@/features/attendance/api";
import { useSession } from "@/features/auth/session";
import { useClasses } from "@/features/classes/api";
import { useExamOptions } from "@/features/exams/api";
import { useFeeTerms } from "@/features/fees/api";

/**
 * Terms and classes to choose from on a report. No one list is open to every role: the fees
 * office reads the fees terms, teachers the exam terms; classes come from the attendance
 * picker (a teacher's own classes) or the class list.
 */
export function useReportOptions() {
  const { can } = useSession();
  const feeTerms = useFeeTerms(can("fees"));
  const examTerms = useExamOptions("", !can("fees") && can("exams"));
  const attendance = useAttendanceClasses(can("attendance"));
  const classList = useClasses({}, !can("attendance") && can("classes"));

  const terms = feeTerms.data
    ? feeTerms.data.results.map((term) => ({ id: term.id, name: term.label }))
    : (examTerms.data?.terms ?? []).map((term) => ({ id: term.id, name: term.name }));
  const current = feeTerms.data?.current ?? examTerms.data?.term.id ?? "";
  const classes = attendance.data
    ? attendance.data.results.map((item) => ({ id: item.id, name: item.name }))
    : (classList.data?.results ?? []).map((item) => ({ id: item.id, name: item.name }));
  return { terms, current, classes };
}
