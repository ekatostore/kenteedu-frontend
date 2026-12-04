import type { Template, TemplateChanges } from "./api";

/** Message templates (07/06). */

export const CHANNEL_NAMES: Record<string, string> = { sms: "SMS", email: "Email", app: "App" };

export const TEMPLATE_LIMITS = {
  name: 80,
  sms_text: 918,
  email_subject: 150,
  email_text: 5000,
  app_text: 300,
} as const;

export type TemplateDraft = Pick<
  Template,
  "name" | "sms_text" | "email_subject" | "email_text" | "app_text" | "channels" | "auto"
>;

export const draftFrom = (template: Template): TemplateDraft => ({
  name: template.name,
  sms_text: template.sms_text,
  email_subject: template.email_subject,
  email_text: template.email_text,
  app_text: template.app_text,
  channels: template.channels,
  auto: template.auto,
});

/** "SMS · Email" in the order the screen uses. */
export const channelsLabel = (channels: string[]) =>
  ["sms", "email", "app"]
    .filter((channel) => channels.includes(channel))
    .map((channel) => CHANNEL_NAMES[channel])
    .join(" · ");

/** What changed, as the API takes it. */
export function templateChanges(template: Template, draft: TemplateDraft): TemplateChanges {
  const changes: TemplateChanges = {};
  const saved = draftFrom(template);
  for (const key of ["name", "sms_text", "email_subject", "email_text", "app_text"] as const) {
    if (draft[key] !== saved[key]) changes[key] = draft[key];
  }
  const sameChannels =
    draft.channels.length === saved.channels.length &&
    draft.channels.every((channel) => saved.channels.includes(channel));
  if (!sameChannels) changes.channels = draft.channels;
  if (draft.auto !== saved.auto) changes.auto = draft.auto;
  return changes;
}

/** Placeholders typed that this template can't fill, e.g. "{amount}" on "Student absent". */
export function unknownPlaceholders(value: string, allowed: string[]): string[] {
  const found = [...value.matchAll(/\{([a-z_]+)\}/g)].map((match) => match[1] ?? "");
  return [...new Set(found.filter((name) => name && !allowed.includes(name)))].sort();
}

/** Put a placeholder where the cursor is (or at the end). */
export function insertAt(value: string, token: string, start: number | null, end: number | null) {
  const from = start ?? value.length;
  const to = end ?? from;
  return {
    value: `${value.slice(0, from)}${token}${value.slice(to)}`,
    cursor: from + token.length,
  };
}

export function draftProblems(
  draft: TemplateDraft,
  allowed: string[],
): Partial<Record<keyof TemplateDraft, string>> {
  const problems: Partial<Record<keyof TemplateDraft, string>> = {};
  if (!draft.name.trim()) problems.name = "Give the template a name.";
  for (const key of ["sms_text", "email_subject", "email_text", "app_text"] as const) {
    const unknown = unknownPlaceholders(draft[key], allowed);
    if (unknown.length > 0)
      problems[key] =
        `{${unknown[0]}} can’t be used here. Use only: ${allowed.map((name) => `{${name}}`).join(", ")}.`;
  }
  if (draft.channels.includes("sms") && !draft.sms_text.trim())
    problems.sms_text = "Write the SMS, or stop sending it by SMS.";
  if (draft.channels.includes("app") && !draft.app_text.trim())
    problems.app_text = "Write the app message, or stop sending it in the app.";
  if (
    draft.channels.includes("email") &&
    (!draft.email_subject.trim() || !draft.email_text.trim())
  ) {
    problems.email_text = "Write the email’s subject and text, or stop sending it by email.";
  }
  return problems;
}
