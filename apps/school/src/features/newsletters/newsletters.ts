/** A school's newsletters: the form's values and who it goes to. Pure. */

import type { Block } from "@repo/ui/newsletter";

import type { Audience, Estimate, Newsletter } from "./api";

export interface Values {
  title: string;
  subject: string;
  preheader: string;
  blocks: Block[];
  audience: Audience;
}

export const EMPTY_AUDIENCE: Audience = {
  parents: true,
  staff: false,
  levels: [],
  classes: [],
  campus: null,
};

/** A new newsletter starts with a heading and some text, to parents. */
export function valuesFrom(item: Newsletter | null, campus: string | null = null): Values {
  if (!item) {
    return {
      title: "",
      subject: "",
      preheader: "",
      blocks: [
        { id: "b1", type: "heading", text: "" },
        { id: "b2", type: "text", text: "" },
      ],
      audience: { ...EMPTY_AUDIENCE, campus },
    };
  }
  return {
    title: item.title,
    subject: item.subject,
    preheader: item.preheader,
    blocks: item.blocks,
    audience: { ...EMPTY_AUDIENCE, ...item.audience },
  };
}

export function saveBody(values: Values): Record<string, unknown> {
  return {
    title: values.title.trim(),
    subject: values.subject.trim(),
    preheader: values.preheader.trim(),
    blocks: values.blocks,
    audience: values.audience,
  };
}

/** Parents of everyone, or only of the chosen levels and classes. */
export function narrowed(audience: Audience): boolean {
  return audience.levels.length > 0 || audience.classes.length > 0;
}

export function toggle(list: readonly string[], id: string, on: boolean): string[] {
  return on ? [...new Set([...list, id])] : list.filter((item) => item !== id);
}

export function audienceProblem(audience: Audience, needsCampus: boolean): string | null {
  if (!audience.parents && !audience.staff) return "Choose parents, staff or both.";
  if (needsCampus && !audience.campus) return "Choose one of your campuses.";
  return null;
}

export function reachLine(estimate: Estimate | undefined): string {
  if (!estimate) return "Working out who it reaches…";
  const people = `${estimate.people.toLocaleString("en-GB")} ${estimate.people === 1 ? "person" : "people"}`;
  const parts = [`Reaches ${people} with an email address`];
  if (estimate.unsubscribed) {
    parts.push(`${estimate.unsubscribed.toLocaleString("en-GB")} unsubscribed won’t get it`);
  }
  return `${parts.join(" · ")}.`;
}

/** The date or time a row shows in the list. */
export function rowDate(row: {
  status: string;
  sent_at: string;
  scheduled_for: string;
  started_at: string;
  updated_at: string;
}): { label: string; value: string } {
  if (row.status === "sent" && row.sent_at) return { label: "Sent", value: row.sent_at };
  if (row.status === "sending")
    return { label: "Started", value: row.started_at || row.updated_at };
  if (row.status === "scheduled" && row.scheduled_for)
    return { label: "Goes out", value: row.scheduled_for };
  return { label: "Edited", value: row.updated_at };
}

/** "2026-12-10" and "08:30" for the date and time inputs, a day ahead at 08:00 by default. */
export function defaultSchedule(now: Date): { date: string; time: string } {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    time: "08:00",
  };
}
