import type {
  Announcement,
  Attachment,
  ComposeOptions,
  Estimate,
  EstimateBody,
  SmsInfo,
} from "./api";

/** Announcements (07/01, 07/02). */

export const AUDIENCE_CHIPS = [
  { value: "", label: "All" },
  { value: "everyone", label: "Everyone" },
  { value: "staff", label: "Staff" },
  { value: "parents", label: "Parents" },
  { value: "students", label: "Students" },
  { value: "classes", label: "Classes" },
] as const;

export const CHANNEL_LABELS: Record<string, string> = { app: "In-app", sms: "SMS", email: "Email" };

/** The API schedules up to 90 days ahead. */
export const MAX_SCHEDULE_DAYS = 90;
export const ATTACHMENT_TYPES = ["application/pdf", "image/png", "image/jpeg"];
export const ATTACHMENT_LIMIT = 10 * 1024 * 1024;

export interface ComposeValues {
  title: string;
  body: string;
  audience: string;
  classes: string[];
  /** Audience "guardians" (G4): chosen on the Students list. */
  students: string[];
  include_parents: boolean;
  include_class_teachers: boolean;
  channels: string[];
  attachment: Attachment | null;
  pinned: boolean;
  delivery: "now" | "schedule";
  date: string;
  time: string;
}

export type ComposeErrors = Partial<
  Record<"title" | "body" | "classes" | "channels" | "date" | "time", string>
>;

const pad = (value: number) => String(value).padStart(2, "0");

/** "2026-11-25" and "18:00" in the browser's time (Ghana is GMT all year). */
export function localParts(value: string | Date): { date: string; time: string } {
  const at = typeof value === "string" ? new Date(value) : value;
  return {
    date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
    time: `${pad(at.getHours())}:${pad(at.getMinutes())}`,
  };
}

export const scheduledIso = (date: string, time: string) =>
  new Date(`${date}T${time}:00`).toISOString();

export function composeValuesFrom(
  item: Announcement | null,
  options: Pick<ComposeOptions, "audiences"> & Partial<Pick<ComposeOptions, "channels">>,
  students: string[] = [],
): ComposeValues {
  const audiences = options.audiences.map((audience) => audience.key);
  // "Message guardians" on the Students list starts a new one for those students' guardians.
  const fromList = item === null && students.length > 0;
  const first = fromList
    ? "guardians"
    : audiences.includes("everyone")
      ? "everyone"
      : (audiences[0] ?? "classes");
  const canText = (options.channels ?? []).some((channel) => channel.key === "sms");
  const scheduled = item?.scheduled_for ? localParts(item.scheduled_for) : { date: "", time: "" };
  return {
    title: item?.title ?? "",
    body: item?.body ?? "",
    audience: item?.audience ?? first,
    classes: item?.classes.map((schoolClass) => schoolClass.id) ?? [],
    students: item ? (item.students ?? []).map((student) => student.id) : students,
    include_parents: item?.include_parents ?? true,
    include_class_teachers: item?.include_class_teachers ?? true,
    // Many guardians have no app, so a message to chosen guardians starts with SMS too.
    channels: item?.channels ?? (fromList && canText ? ["app", "sms"] : ["app"]),
    attachment: item?.attachment ?? null,
    pinned: item?.pinned ?? false,
    delivery: item?.status === "scheduled" ? "schedule" : "now",
    date: scheduled.date,
    time: scheduled.time,
  };
}

export function validateCompose(values: ComposeValues, sending: boolean, now: Date): ComposeErrors {
  const errors: ComposeErrors = {};
  if (!values.title.trim()) errors.title = "Give the announcement a title.";
  if (!values.body.trim()) errors.body = "Write the message.";
  if (!sending) return errors;
  if (values.audience === "classes" && values.classes.length === 0)
    errors.classes = "Choose at least one class.";
  if (values.audience === "guardians" && values.students.length === 0)
    errors.classes = "Choose the students on the Students list first.";
  if (values.channels.length === 0) errors.channels = "Choose at least one channel.";
  if (values.delivery === "schedule") {
    if (!values.date) errors.date = "Choose the day.";
    if (!values.time) errors.time = "Choose the time.";
    if (values.date && values.time) {
      const at = new Date(`${values.date}T${values.time}:00`);
      const latest = new Date(now.getTime() + MAX_SCHEDULE_DAYS * 86_400_000);
      if (at <= now) errors.time = "Choose a time in the future.";
      else if (at > latest) errors.date = `Schedule up to ${MAX_SCHEDULE_DAYS} days ahead.`;
    }
  }
  return errors;
}

export function composeBody(values: ComposeValues, delivery: "draft" | "now" | "schedule") {
  return {
    title: values.title.trim(),
    body: values.body.trim(),
    audience: values.audience,
    classes: values.audience === "classes" ? values.classes : [],
    students: values.audience === "guardians" ? values.students : [],
    include_parents: values.include_parents,
    include_class_teachers: values.include_class_teachers,
    channels: values.channels,
    attachment: values.attachment?.id ?? null,
    pinned: values.pinned,
    delivery,
    scheduled_for:
      delivery === "schedule" && values.date && values.time
        ? scheduledIso(values.date, values.time)
        : null,
  };
}

export function estimateBody(values: ComposeValues): EstimateBody {
  return {
    title: values.title.trim(),
    body: values.body.trim(),
    audience: values.audience,
    classes: values.audience === "classes" ? values.classes : [],
    ...(values.audience === "guardians" ? { students: values.students } : {}),
    include_parents: values.include_parents,
    include_class_teachers: values.include_class_teachers,
  };
}

/** "Guardians of 3 chosen students" */
export function guardiansLabel(count: number): string {
  return `Guardians of ${count} chosen ${count === 1 ? "student" : "students"}`;
}

/** The line under each channel: "Free · 80 recipients", "80 messages · about 160 credits". */
export function channelLine(channel: string, estimate: Estimate | undefined): string {
  if (!estimate) return "";
  if (channel === "app")
    return `Free · ${estimate.app} ${estimate.app === 1 ? "recipient" : "recipients"}`;
  if (channel === "sms")
    return `${estimate.sms} ${estimate.sms === 1 ? "message" : "messages"} · about ${estimate.credits} credits`;
  if (channel === "email")
    return `${estimate.email} ${estimate.email === 1 ? "recipient" : "recipients"} with email`;
  return "";
}

/** "148 / 160 characters · 1 SMS". */
export const smsLine = (info: SmsInfo) =>
  `${info.characters} / ${info.limit} characters · ${info.parts} SMS${info.parts === 1 ? "" : " each"}`;

export function readLine(reach: Announcement["reach"]): string {
  if (!reach || reach.read === null || reach.of === null || reach.of === 0) return "";
  return `Read by ${reach.read.toLocaleString("en-GB")} of ${reach.of.toLocaleString("en-GB")}`;
}

export function checkAttachment(file: File): string | null {
  if (!ATTACHMENT_TYPES.includes(file.type)) return "Choose a PDF, PNG or JPEG file.";
  if (file.size > ATTACHMENT_LIMIT) return "Files can be up to 10 MB.";
  return null;
}

/** The send button's words for what will happen. */
export function sendLabel(values: Pick<ComposeValues, "delivery">) {
  return values.delivery === "schedule" ? "Schedule announcement" : "Send announcement";
}
