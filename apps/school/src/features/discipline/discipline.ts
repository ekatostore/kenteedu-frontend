/** Discipline: what the pages share that needs no React (tested in discipline.test.ts). */

export const STATUS_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  open: "warning",
  resolved: "success",
};

/** Badge tone for an action: suspension and exclusion stand out. */
export function actionTone(action: string): "neutral" | "info" | "warning" | "danger" {
  if (action === "suspension" || action === "exclusion") return "danger";
  if (action === "parents_called") return "warning";
  if (action === "none") return "neutral";
  return "info";
}

export interface IncidentValues {
  students: { id: string; name: string; detail: string }[];
  incident_type: string;
  occurred_on: string;
  occurred_at: string;
  location: string;
  description: string;
  action: string;
  action_notes: string;
  suspended_from: string;
  suspended_until: string;
  shared_with_parents: boolean;
}

export type IncidentErrors = Partial<Record<keyof IncidentValues, string>>;

export function emptyIncident(today: string): IncidentValues {
  return {
    students: [],
    incident_type: "",
    occurred_on: today,
    occurred_at: "",
    location: "",
    description: "",
    action: "none",
    action_notes: "",
    suspended_from: "",
    suspended_until: "",
    shared_with_parents: false,
  };
}

export function validateIncident(
  values: IncidentValues,
  today: string,
  { needStudents = true }: { needStudents?: boolean } = {},
): IncidentErrors {
  const errors: IncidentErrors = {};
  if (needStudents && values.students.length === 0) errors.students = "Choose the student.";
  if (!values.incident_type) errors.incident_type = "Choose what happened.";
  if (!values.occurred_on) errors.occurred_on = "Choose the day.";
  else if (values.occurred_on > today) errors.occurred_on = "Choose today or an earlier day.";
  if (!values.description.trim()) errors.description = "Say what happened.";
  if (values.action === "suspension") {
    if (!values.suspended_from) errors.suspended_from = "Choose the first day.";
    if (!values.suspended_until) errors.suspended_until = "Choose the last day.";
    else if (values.suspended_from && values.suspended_until < values.suspended_from)
      errors.suspended_until = "After the first day.";
  }
  return errors;
}

export function incidentBody(values: IncidentValues, { manages }: { manages: boolean }) {
  const suspension = values.action === "suspension";
  return {
    incident_type: values.incident_type,
    occurred_on: values.occurred_on,
    occurred_at: values.occurred_at || null,
    location: values.location.trim(),
    description: values.description.trim(),
    action: values.action,
    action_notes: values.action_notes.trim(),
    suspended_from: suspension ? values.suspended_from : null,
    suspended_until: suspension ? values.suspended_until : null,
    // Only the discipline office decides what parents see.
    ...(manages ? { shared_with_parents: values.shared_with_parents } : {}),
  };
}

/** "Suspended 4 Dec – 6 Dec" */
export function suspensionText(from: string | null, until: string | null): string {
  if (!from || !until) return "";
  const day = (value: string) =>
    new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  return `Suspended ${day(from)} – ${day(until)}`;
}
