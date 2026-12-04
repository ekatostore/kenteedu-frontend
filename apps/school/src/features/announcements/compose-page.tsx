"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { Paperclip, Send, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";

import { useSession } from "@/features/auth/session";
import { useSchoolBrand } from "@/features/school/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { studentsFromSearch } from "@/features/students/filters";
import { FALLBACK_ERROR } from "@/lib/api";
import { bytes } from "@/lib/format";

import {
  useAnnouncement,
  useComposeOptions,
  useEstimate,
  useSaveAnnouncement,
  useUploadAttachment,
  useDeleteAnnouncement,
  type Announcement,
  type ComposeOptions,
  type EstimateBody,
} from "./api";
import {
  channelLine,
  checkAttachment,
  composeBody,
  composeValuesFrom,
  estimateBody,
  guardiansLabel,
  localParts,
  MAX_SCHEDULE_DAYS,
  sendLabel,
  smsLine,
  validateCompose,
  type ComposeErrors,
  type ComposeValues,
} from "./announcements";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const FIELDS = ["title", "body", "classes", "channels", "date", "time"] as const;

/** The value a moment after it stops changing, so the estimate isn't asked on every keystroke. */
function useSettled<T>(value: T, delay = 500): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function errorsFrom(failure: unknown): ComposeErrors {
  if (!(failure instanceof ApiError)) return {};
  const found: ComposeErrors = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    if (key === "scheduled_for" && messages[0]) found.time = messages[0];
    const field = FIELDS.find((item) => item === key || key.startsWith(`${item}.`));
    if (field && messages[0] && !found[field]) found[field] = messages[0];
  }
  return found;
}

function Radio({
  name,
  value,
  checked,
  label,
  onChange,
}: {
  name: string;
  value: string;
  checked: boolean;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        className="size-5 cursor-pointer accent-success"
        onChange={() => onChange(value)}
      />
      {label}
    </label>
  );
}

function Compose({
  item,
  options,
  students,
}: {
  item: Announcement | null;
  options: ComposeOptions;
  students: string[];
}) {
  const router = useRouter();
  const brand = useSchoolBrand();
  const save = useSaveAnnouncement();
  const remove = useDeleteAnnouncement();
  const upload = useUploadAttachment();
  const [values, setValues] = useState<ComposeValues>(() =>
    composeValuesFrom(item, options, students),
  );
  // Reached from the Students list ("Message guardians"), or a saved one for chosen guardians.
  const audiences =
    values.students.length > 0
      ? [{ key: "guardians", label: guardiansLabel(values.students.length) }, ...options.audiences]
      : options.audiences;
  const [errors, setErrors] = useState<ComposeErrors>({});
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // When the page opened: the date picker's limits (reading the clock in render isn't pure).
  const [openedAt] = useState(() => Date.now());
  const set = (next: Partial<ComposeValues>) => setValues((current) => ({ ...current, ...next }));
  const [campus, setCampus] = useState(
    () =>
      item?.campus?.id ??
      (options.campus_required && options.campuses.length === 1
        ? (options.campuses[0]?.id ?? "")
        : ""),
  );
  const campusPart = options.campuses.length > 0 ? { campus: campus || null } : {};
  const asked = JSON.parse(
    useSettled(JSON.stringify({ ...estimateBody(values), ...campusPart })),
  ) as EstimateBody;
  const ready =
    (asked.audience !== "classes" || asked.classes.length > 0) &&
    (asked.audience !== "guardians" || (asked.students ?? []).length > 0);
  const estimate = useEstimate(asked, ready);
  const counts = ready ? estimate.data : undefined;
  const classNames = new Map(
    options.classes.map((schoolClass) => [schoolClass.id, schoolClass.name]),
  );
  const left = options.classes.filter((schoolClass) => !values.classes.includes(schoolClass.id));
  const today = localParts(new Date(openedAt)).date;
  const latest = localParts(new Date(openedAt + MAX_SCHEDULE_DAYS * 86_400_000)).date;

  function send(delivery: "draft" | "now" | "schedule") {
    save.mutate(
      { id: item?.id, body: { ...composeBody(values, delivery), ...campusPart } },
      {
        onSuccess: () => router.push("/announcements"),
        onError: (failure) => {
          setConfirming(false);
          setErrors(errorsFrom(failure));
        },
      },
    );
  }

  function check(sending: boolean): boolean {
    const found = validateCompose(values, sending, new Date());
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  function attach(file: File | undefined) {
    if (!file) return;
    const problem = checkAttachment(file);
    setFileProblem(problem);
    if (problem) return;
    upload.mutate(file, {
      onSuccess: (attachment) => set({ attachment }),
      onError: (failure) => setFileProblem(failure.message || FALLBACK_ERROR),
    });
  }

  const fieldErrors = Object.keys(errors).length > 0;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex flex-col gap-6">
        {save.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <section aria-labelledby="message-heading" className={card}>
          <h2 id="message-heading" className="font-display text-title text-ink">
            Message
          </h2>
          <div className="mt-4 flex flex-col gap-5">
            <Field id="compose-title" label="Title" required error={errors.title}>
              {(props) => (
                <Input
                  {...props}
                  maxLength={150}
                  value={values.title}
                  onChange={(event) => set({ title: event.target.value })}
                />
              )}
            </Field>
            <Field
              id="compose-body"
              label="Message"
              required
              error={errors.body}
              hint={counts ? smsLine(counts.sms_info) : "160 characters fit in one SMS."}
            >
              {(props) => (
                <Textarea
                  {...props}
                  rows={6}
                  maxLength={2000}
                  value={values.body}
                  onChange={(event) => set({ body: event.target.value })}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-accent-line bg-surface-subtle p-4">
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"
              >
                <Upload className="size-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col font-sans">
                {values.attachment ? (
                  <>
                    <span className="truncate text-body font-bold text-ink">
                      <Paperclip aria-hidden="true" className="me-1 inline size-4" />
                      {values.attachment.filename}
                    </span>
                    <span className="text-caption text-muted">{bytes(values.attachment.size)}</span>
                  </>
                ) : (
                  <>
                    <span className="text-body font-bold text-ink">Attach a file (optional)</span>
                    <span className="text-caption text-muted">PDF or image up to 10 MB</span>
                  </>
                )}
              </div>
              {values.attachment ? (
                <Button variant="ghost" size="sm" onClick={() => set({ attachment: null })}>
                  <X aria-hidden="true" /> Remove file
                </Button>
              ) : (
                <label
                  htmlFor="compose-file"
                  className="hover-tint inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success"
                >
                  {upload.isPending ? "Uploading…" : "Browse files"}
                  <input
                    id="compose-file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    className="sr-only"
                    disabled={upload.isPending}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      attach(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
            {fileProblem && (
              <Alert tone="danger" role="alert">
                {fileProblem}
              </Alert>
            )}
          </div>
        </section>

        <section aria-labelledby="audience-heading" className={card}>
          <h2 id="audience-heading" className="font-display text-title text-ink">
            Audience
          </h2>
          {options.campuses.length > 0 && (
            <Field id="compose-campus" label="Campus" className="mt-3 max-w-sm">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={campus}
                  onChange={(event) => setCampus(event.target.value)}
                >
                  {!options.campus_required && <option value="">The whole school</option>}
                  {options.campuses.map((choice) => (
                    <option key={choice.id} value={choice.id}>
                      {choice.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <FieldSet legend="Who receives it" className="mt-3" error={errors.classes}>
            <div className="flex flex-wrap gap-x-6">
              {audiences.map((audience) => (
                <Radio
                  key={audience.key}
                  name="audience"
                  value={audience.key}
                  label={audience.label}
                  checked={values.audience === audience.key}
                  onChange={(value) => set({ audience: value })}
                />
              ))}
            </div>
          </FieldSet>
          {values.audience === "classes" && (
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {values.classes.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full bg-brand py-1 ps-3 pe-1 font-sans text-body-sm font-bold text-on-dark"
                  >
                    {classNames.get(id) ?? "Class"}
                    <button
                      type="button"
                      className="inline-flex size-7 items-center justify-center rounded-full hover:bg-white/15"
                      onClick={() => set({ classes: values.classes.filter((item) => item !== id) })}
                    >
                      <X aria-hidden="true" className="size-4" />
                      <span className="sr-only">{`Remove ${classNames.get(id) ?? "class"}`}</span>
                    </button>
                  </span>
                ))}
                {left.length > 0 && (
                  <>
                    <label htmlFor="compose-add-class" className="sr-only">
                      Add a class
                    </label>
                    <NativeSelect
                      id="compose-add-class"
                      className="w-auto min-w-40"
                      value=""
                      onChange={(event) =>
                        event.target.value &&
                        set({ classes: [...values.classes, event.target.value] })
                      }
                    >
                      <option value="">+ Add class</option>
                      {left.map((schoolClass) => (
                        <option key={schoolClass.id} value={schoolClass.id}>
                          {schoolClass.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-2">
                <Checkbox
                  checked={values.include_parents}
                  onChange={(event) => set({ include_parents: event.target.checked })}
                  label="Include parents of these classes"
                />
                <Checkbox
                  checked={values.include_class_teachers}
                  onChange={(event) => set({ include_class_teachers: event.target.checked })}
                  label="Include class teachers"
                />
              </div>
            </div>
          )}
          {counts && (
            <p className="mt-4 font-sans text-body-sm text-ink-soft">{`Reaches ${counts.people.toLocaleString("en-GB")} ${counts.people === 1 ? "person" : "people"}, each counted once.`}</p>
          )}
        </section>

        <section aria-labelledby="channels-heading" className={card}>
          <h2 id="channels-heading" className="font-display text-title text-ink">
            Channels
          </h2>
          <FieldSet legend="How it’s sent" className="mt-3" error={errors.channels}>
            <div className="flex flex-col gap-3">
              {options.channels.map((channel) => (
                <Checkbox
                  key={channel.key}
                  checked={values.channels.includes(channel.key)}
                  onChange={(event) =>
                    set({
                      channels: event.target.checked
                        ? [...values.channels, channel.key]
                        : values.channels.filter((item) => item !== channel.key),
                    })
                  }
                  label={channel.label}
                  description={channelLine(channel.key, counts) || undefined}
                />
              ))}
            </div>
          </FieldSet>
          {options.channels.length === 1 && (
            <p className="mt-3 font-sans text-caption text-muted">
              SMS and email announcements are sent by the office or an admin.
            </p>
          )}
        </section>

        <section aria-labelledby="delivery-heading" className={card}>
          <h2 id="delivery-heading" className="font-display text-title text-ink">
            Delivery
          </h2>
          <FieldSet legend="When" className="mt-3">
            <div className="flex flex-wrap gap-x-6">
              <Radio
                name="delivery"
                value="now"
                label="Send now"
                checked={values.delivery === "now"}
                onChange={() => set({ delivery: "now" })}
              />
              <Radio
                name="delivery"
                value="schedule"
                label="Schedule"
                checked={values.delivery === "schedule"}
                onChange={() => set({ delivery: "schedule" })}
              />
            </div>
          </FieldSet>
          {values.delivery === "schedule" && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="compose-date" label="Date" required error={errors.date}>
                {(props) => (
                  <Input
                    {...props}
                    type="date"
                    min={today}
                    max={latest}
                    value={values.date}
                    onChange={(event) => set({ date: event.target.value })}
                  />
                )}
              </Field>
              <Field id="compose-time" label="Time" required error={errors.time}>
                {(props) => (
                  <Input
                    {...props}
                    type="time"
                    value={values.time}
                    onChange={(event) => set({ time: event.target.value })}
                  />
                )}
              </Field>
            </div>
          )}
          {options.can_pin && (
            <div className="mt-4">
              <Checkbox
                checked={values.pinned}
                onChange={(event) => set({ pinned: event.target.checked })}
                label="Pin to top of the feed"
              />
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-4 xl:sticky xl:top-6">
        <section aria-labelledby="preview-heading" className={card}>
          <h2 id="preview-heading" className="font-display text-title text-ink">
            Preview
          </h2>
          <div className="mx-auto mt-4 max-w-xs rounded-[2rem] border-[10px] border-brand bg-surface p-4">
            <p className="font-sans text-caption text-ink-soft">{`${brand.data?.name ?? "School"} · now`}</p>
            <div className="mt-2 rounded-xl border border-line bg-surface-raised p-4 font-sans">
              <p className="text-body font-bold text-ink">{values.title.trim() || "Title"}</p>
              <p className="mt-1 text-body-sm whitespace-pre-line text-ink-soft">
                {values.body.trim() || "Your message appears here."}
              </p>
            </div>
          </div>
          <p className="mt-3 text-center font-sans text-body-sm text-muted">
            Preview on a parent’s phone
          </p>
        </section>
        {remove.isError && (
          <Alert tone="danger" role="alert">
            {remove.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {item && (
            <Button
              variant="ghost"
              className="text-danger-ink sm:me-auto"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() =>
                remove.mutate(item.id, { onSuccess: () => router.push("/announcements") })
              }
            >
              Delete
            </Button>
          )}
          <Button
            variant="outline"
            loading={save.isPending && !confirming}
            loadingText="Saving…"
            onClick={() => check(false) && send("draft")}
          >
            Save draft
          </Button>
          <Button onClick={() => check(true) && setConfirming(true)}>
            <Send aria-hidden="true" /> {sendLabel(values)}
          </Button>
        </div>
      </div>

      <Dialog open={confirming} onOpenChange={(open) => !save.isPending && setConfirming(open)}>
        <DialogContent
          title={
            values.delivery === "schedule"
              ? "Schedule this announcement?"
              : "Send this announcement now?"
          }
          description={
            values.delivery === "schedule" && values.date && values.time
              ? `It goes out on ${values.date} at ${values.time}. You can change it until then.`
              : "It goes out straight away and can’t be called back from SMS or email."
          }
        >
          <DialogBody>
            {counts ? (
              <ul className="flex list-disc flex-col gap-1 ps-5 font-sans text-body-sm text-ink">
                <li>{`${counts.people.toLocaleString("en-GB")} ${counts.people === 1 ? "person" : "people"}`}</li>
                {values.channels.map((channel) => (
                  <li
                    key={channel}
                  >{`${channel === "app" ? "In-app" : channel === "sms" ? "SMS" : "Email"}: ${channelLine(channel, counts)}`}</li>
                ))}
              </ul>
            ) : (
              <p className="font-sans text-body-sm text-muted">Working out who it reaches…</p>
            )}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={save.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              loading={save.isPending}
              loadingText="Sending…"
              onClick={() => send(values.delivery === "schedule" ? "schedule" : "now")}
            >
              {sendLabel(values)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** New announcement (07/02), and changing a draft or scheduled one (`id`). */
export function ComposePage({ id = "" }: { id?: string }) {
  const { can } = useSession();
  const params = useSearchParams();
  // From "Message guardians" on the Students list: /announcements/new?students=a,b
  const students = id ? [] : studentsFromSearch(params);
  const options = useComposeOptions(can("announcements", "create"));
  const existing = useAnnouncement(id);
  const editable = !id || (existing.data && ["draft", "scheduled"].includes(existing.data.status));
  return (
    <>
      <PageHeader
        eyebrow={`Communication / Announcements / ${id ? "Edit" : "New"}`}
        title={id ? "Edit announcement" : "New announcement"}
      />
      <RequiresAccess module="announcements" action="create">
        {options.isPending || (id && existing.isPending) ? (
          <Skeleton className="h-[40rem] rounded-2xl" />
        ) : options.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t open the form">
            {options.error.message}
          </Alert>
        ) : id && existing.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t open this announcement">
            {existing.error.message}
          </Alert>
        ) : !editable ? (
          <Alert tone="info" title="This announcement has been sent">
            <span className="flex flex-col items-start gap-2">
              Sent announcements can’t be changed.
              <Link href="/announcements" className="font-bold underline">
                Back to announcements
              </Link>
            </span>
          </Alert>
        ) : (
          <Compose
            key={id || "new"}
            item={id ? (existing.data ?? null) : null}
            options={options.data}
            students={students}
          />
        )}
      </RequiresAccess>
    </>
  );
}
