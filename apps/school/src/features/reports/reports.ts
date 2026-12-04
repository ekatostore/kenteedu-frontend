import type { Catalogue, Report, Schedule, ScheduleBody } from "./api";

/** Reports & analytics (04/06). */

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const MAX_RECIPIENTS = 10;

/** Sections with only the reports whose title or description matches. */
export function filterCatalogue(sections: Catalogue["sections"], q: string): Catalogue["sections"] {
  const needle = q.trim().toLowerCase();
  if (!needle) return sections;
  return sections
    .map((section) => ({
      ...section,
      reports: section.reports.filter((report) =>
        `${report.title} ${report.description}`.toLowerCase().includes(needle),
      ),
    }))
    .filter((section) => section.reports.length > 0);
}

export interface DownloadValues {
  term: string;
  class: string;
  period: "term" | "year";
  output: string;
}

export const downloadValuesFrom = (report: Report, term: string): DownloadValues => ({
  term,
  class: "",
  period: "term",
  output: report.formats[0] ?? "csv",
});

/** ?term=&class=&period=&output= for the parameters this report takes. */
export function downloadQuery(report: Report, values: DownloadValues) {
  return {
    term: report.params.includes("term") ? values.term || undefined : undefined,
    class:
      report.params.includes("class") || report.needs_class ? values.class || undefined : undefined,
    period: report.params.includes("period") ? values.period : undefined,
    output: values.output,
  };
}

export const fileName = (report: Report, output: string) =>
  `${report.key.replace(/_/g, "-")}.${output}`;

const ordinal = (day: number) => {
  const tens = day % 100;
  if (tens >= 11 && tens <= 13) return `${day}th`;
  return `${day}${{ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th"}`;
};

/** "Weekly on Monday", "Monthly on the 1st". */
export function describeSchedule(
  schedule: Pick<Schedule, "frequency" | "weekday" | "day_of_month">,
): string {
  if (schedule.frequency === "weekly")
    return `Weekly on ${WEEKDAYS[schedule.weekday ?? 0] ?? "Monday"}`;
  return `Monthly on the ${ordinal(schedule.day_of_month ?? 1)}`;
}

export interface ScheduleValues {
  report: string;
  class: string;
  period: "term" | "year";
  frequency: "weekly" | "monthly";
  weekday: string;
  day_of_month: string;
  recipients: string;
  active: boolean;
}

export type ScheduleErrors = Partial<
  Record<"report" | "class" | "day_of_month" | "recipients", string>
>;

export function scheduleValuesFrom(schedule: Schedule | null, email: string): ScheduleValues {
  return {
    report: schedule?.report ?? "",
    class: schedule?.params.class ?? "",
    period: schedule?.params.period === "year" ? "year" : "term",
    frequency: schedule?.frequency === "monthly" ? "monthly" : "weekly",
    weekday: String(schedule?.weekday ?? 0),
    day_of_month: String(schedule?.day_of_month ?? 1),
    recipients: schedule ? schedule.recipients.join(", ") : email,
    active: schedule?.active ?? true,
  };
}

/** Addresses split on commas, semicolons, spaces or new lines. */
export const emailsIn = (text: string) =>
  text
    .split(/[\s,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSchedule(
  values: ScheduleValues,
  report: Report | undefined,
): ScheduleErrors {
  const errors: ScheduleErrors = {};
  if (!report) errors.report = "Choose a report.";
  else if (!report.formats.includes("csv"))
    errors.report = "This report can’t be emailed: it only comes as a PDF.";
  else if (report.needs_class && !values.class) errors.class = "Choose a class.";
  const day = Number(values.day_of_month);
  if (values.frequency === "monthly" && (!Number.isInteger(day) || day < 1 || day > 28))
    errors.day_of_month = "Choose a day from 1 to 28.";
  const emails = emailsIn(values.recipients);
  if (emails.length === 0) errors.recipients = "Add at least one email address.";
  else if (emails.length > MAX_RECIPIENTS)
    errors.recipients = `Send to up to ${MAX_RECIPIENTS} addresses.`;
  else {
    const wrong = emails.find((email) => !EMAIL.test(email));
    if (wrong) errors.recipients = `“${wrong}” isn’t an email address.`;
  }
  return errors;
}

export function scheduleBody(values: ScheduleValues, report: Report): ScheduleBody {
  const params: Record<string, string> = {};
  if ((report.params.includes("class") || report.needs_class) && values.class)
    params.class = values.class;
  if (report.params.includes("period")) params.period = values.period;
  return {
    report: values.report,
    params,
    frequency: values.frequency,
    ...(values.frequency === "weekly"
      ? { weekday: Number(values.weekday) }
      : { day_of_month: Number(values.day_of_month) }),
    recipients: emailsIn(values.recipients),
    active: values.active,
  };
}
