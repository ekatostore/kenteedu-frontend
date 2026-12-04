import type { Visit } from "./api";

/** Health: what the pages share that needs no React (tested in health.test.ts). */

export const OUTCOMES = [
  { value: "back_to_class", label: "Back to class" },
  { value: "rested", label: "Rested in the sick bay" },
  { value: "sent_home", label: "Sent home" },
  { value: "referred", label: "Referred to a hospital or clinic" },
] as const;

/** Sent home or referred: always shared, and the family is told. */
export const ALWAYS_SHARED = new Set(["sent_home", "referred"]);

export function outcomeTone(outcome: string): "neutral" | "info" | "warning" | "danger" {
  if (outcome === "referred") return "danger";
  if (outcome === "sent_home") return "warning";
  if (outcome === "rested") return "info";
  return "neutral";
}

export interface VisitValues {
  student: { id: string; name: string; detail: string }[];
  visited_at: string;
  complaint: string;
  temperature: string;
  treatment: string;
  medication: string;
  outcome: string;
  referred_to: string;
  guardian_contacted: boolean;
  notes: string;
  shared_with_parents: boolean;
}

export type VisitErrors = Partial<Record<keyof VisitValues, string>>;

/** "2026-12-03T09:40" in the browser's time (Ghana is GMT). */
export function localNow(now: Date): string {
  const shifted = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

export function visitValuesFrom(visit: Visit | null, now: string): VisitValues {
  return {
    student: visit
      ? [{ id: visit.student.id, name: visit.student.full_name, detail: visit.student.class_name }]
      : [],
    visited_at: visit ? localNow(new Date(visit.visited_at)) : now,
    complaint: visit?.complaint ?? "",
    temperature: visit?.temperature ?? "",
    treatment: visit?.treatment ?? "",
    medication: visit?.medication ?? "",
    outcome: visit?.outcome ?? "back_to_class",
    referred_to: visit?.referred_to ?? "",
    guardian_contacted: visit?.guardian_contacted ?? false,
    notes: visit?.notes ?? "",
    shared_with_parents: visit?.shared_with_parents ?? false,
  };
}

export function validateVisit(values: VisitValues, now: string): VisitErrors {
  const errors: VisitErrors = {};
  if (values.student.length === 0) errors.student = "Choose the student.";
  if (!values.complaint.trim()) errors.complaint = "Say what the student came in with.";
  if (!values.visited_at) errors.visited_at = "Choose when.";
  else if (values.visited_at > now) errors.visited_at = "Choose now or earlier.";
  if (values.temperature.trim()) {
    const value = Number(values.temperature);
    if (!Number.isFinite(value) || value < 30 || value > 45)
      errors.temperature = "Between 30 and 45 °C.";
  }
  return errors;
}

export function visitBody(values: VisitValues) {
  return {
    student: values.student[0]?.id,
    visited_at: new Date(values.visited_at).toISOString(),
    complaint: values.complaint.trim(),
    temperature: values.temperature.trim() ? Number(values.temperature).toFixed(1) : null,
    treatment: values.treatment.trim(),
    medication: values.medication.trim(),
    outcome: values.outcome,
    referred_to: values.outcome === "referred" ? values.referred_to.trim() : "",
    guardian_contacted: values.guardian_contacted,
    notes: values.notes.trim(),
    shared_with_parents: ALWAYS_SHARED.has(values.outcome) || values.shared_with_parents,
  };
}
