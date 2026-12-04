"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { EmailPreview } from "@repo/ui/email-preview";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import {
  blockProblems,
  hasContent,
  LIMITS,
  parseAddresses,
  problemsFromApi,
  scheduleInstant,
  scheduleProblem,
  type BlockProblems,
  type NewsletterImage,
} from "@repo/ui/newsletter";
import { BlockEditor } from "@repo/ui/newsletter-editor";
import { Textarea } from "@repo/ui/textarea";
import { CalendarClock, FlaskConical, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { clock, shortDay } from "@/lib/format";

import {
  useDeleteNewsletter,
  useEstimate,
  useNewsletterAction,
  usePreview,
  useSaveNewsletter,
  useSendTest,
  useUploadImage,
  type Audience,
  type Newsletter,
  type NewsletterOptions,
  type PreviewBody,
} from "./api";
import {
  audienceProblem,
  defaultSchedule,
  narrowed,
  reachLine,
  saveBody,
  toggle,
  valuesFrom,
  type Values,
} from "./newsletters";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

interface Errors {
  title?: string;
  subject?: string;
  preheader?: string;
  audience?: string;
  blocks?: string;
}

/** The value a moment after it stops changing, so the API isn't asked on every keystroke. */
function useSettled<T>(value: T, delay = 600): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function errorsFrom(failure: unknown): Errors {
  if (!(failure instanceof ApiError)) return {};
  const found: Errors = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const message = messages[0];
    if (!message) continue;
    if (key === "title" || key === "subject" || key === "preheader") found[key] ??= message;
    else if (key === "blocks") found.blocks ??= message;
    else if (key === "audience" || key.startsWith("audience.") || key === "campus")
      found.audience ??= message;
  }
  return found;
}

function AudiencePanel({
  audience,
  options,
  error,
  onChange,
}: {
  audience: Audience;
  options: NewsletterOptions;
  error?: string;
  onChange: (audience: Audience) => void;
}) {
  const set = (patch: Partial<Audience>) => onChange({ ...audience, ...patch });
  const some = narrowed(audience);
  const levelNames = new Map(options.levels.map((level) => [level.id, level.name]));
  const chosenClasses = new Map(options.classes.map((c) => [c.id, c.name]));
  const left = options.classes.filter((c) => !audience.classes.includes(c.id));
  return (
    <div className="flex flex-col gap-4">
      {options.campuses.length > 0 && (
        <Field id="newsletter-campus" label="Campus" className="max-w-sm">
          {(control) => (
            <NativeSelect
              {...control}
              value={audience.campus ?? ""}
              onChange={(event) => set({ campus: event.target.value || null })}
            >
              {!options.campus_limited && <option value="">The whole school</option>}
              {options.campus_limited && <option value="">Choose a campus</option>}
              {options.campuses.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      )}
      <FieldSet legend="Who gets it" error={error}>
        <div className="flex flex-col gap-3">
          <Checkbox
            checked={audience.parents}
            onChange={(event) => set({ parents: event.target.checked })}
            label="Parents and guardians"
            description="Of students on roll, with an email address on file."
          />
          <Checkbox
            checked={audience.staff}
            onChange={(event) => set({ staff: event.target.checked })}
            label="Staff"
            description="Everyone on the staff list with an email address."
          />
        </div>
      </FieldSet>
      {audience.parents && (
        <div className="flex flex-col gap-3 rounded-xl bg-surface-subtle p-4">
          <FieldSet legend="Which parents">
            <div className="flex flex-wrap gap-x-6">
              {[
                { value: false, label: "Every class" },
                { value: true, label: "Chosen levels and classes" },
              ].map((choice) => (
                <label
                  key={String(choice.value)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
                >
                  <input
                    type="radio"
                    name="newsletter-which"
                    className="size-5 cursor-pointer accent-success"
                    checked={some === choice.value}
                    onChange={() =>
                      choice.value
                        ? set({ levels: options.levels[0] ? [options.levels[0].id] : [] })
                        : set({ levels: [], classes: [] })
                    }
                  />
                  {choice.label}
                </label>
              ))}
            </div>
          </FieldSet>
          {some && (
            <>
              <FieldSet legend="Levels">
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  {options.levels.map((level) => (
                    <Checkbox
                      key={level.id}
                      checked={audience.levels.includes(level.id)}
                      onChange={(event) =>
                        set({ levels: toggle(audience.levels, level.id, event.target.checked) })
                      }
                      label={levelNames.get(level.id) ?? level.name}
                    />
                  ))}
                </div>
              </FieldSet>
              <div className="flex flex-wrap items-center gap-2">
                {audience.classes.map((id) => (
                  <Button
                    key={id}
                    type="button"
                    size="sm"
                    variant="brand"
                    onClick={() => set({ classes: toggle(audience.classes, id, false) })}
                  >
                    {chosenClasses.get(id) ?? "Class"}
                    <span aria-hidden="true">×</span>
                    <span className="sr-only">(remove)</span>
                  </Button>
                ))}
                {left.length > 0 && (
                  <>
                    <label htmlFor="newsletter-add-class" className="sr-only">
                      Add a class
                    </label>
                    <NativeSelect
                      id="newsletter-add-class"
                      className="w-auto min-w-40"
                      value=""
                      onChange={(event) =>
                        event.target.value &&
                        set({ classes: toggle(audience.classes, event.target.value, true) })
                      }
                    >
                      <option value="">+ Add one class</option>
                      {left.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Editor({ item, options }: { item: Newsletter | null; options: NewsletterOptions }) {
  const router = useRouter();
  const save = useSaveNewsletter();
  const act = useNewsletterAction();
  const test = useSendTest();
  const remove = useDeleteNewsletter();
  const upload = useUploadImage();
  const [id, setId] = useState(item?.id ?? "");
  const [status, setStatus] = useState(item?.status ?? "draft");
  const [scheduledFor, setScheduledFor] = useState(item?.scheduled_for ?? "");
  const [values, setValues] = useState<Values>(() =>
    valuesFrom(
      item,
      options.campus_limited && options.campuses.length === 1
        ? (options.campuses[0]?.id ?? null)
        : null,
    ),
  );
  const [uploaded, setUploaded] = useState<Record<string, NewsletterImage>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [problems, setProblems] = useState<BlockProblems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"send" | "schedule" | "test" | null>(null);
  const [testTo, setTestTo] = useState(options.my_email);
  const [testProblem, setTestProblem] = useState<string | null>(null);
  const [openedAt] = useState(() => Date.now());
  const [when, setWhen] = useState(() => defaultSchedule(new Date(openedAt)));
  const [whenProblem, setWhenProblem] = useState<string | null>(null);
  const busy = save.isPending || act.isPending || test.isPending;

  const set = (patch: Partial<Values>) => setValues((current) => ({ ...current, ...patch }));
  const images = { ...item?.images, ...uploaded };
  // Settled as text: a new object each render would never settle.
  const previewText = useSettled(
    JSON.stringify({ subject: values.subject, preheader: values.preheader, blocks: values.blocks }),
  );
  const previewBody = JSON.parse(previewText) as PreviewBody;
  const preview = usePreview(previewBody);
  const audienceText = useSettled(JSON.stringify(values.audience));
  const settledAudience = JSON.parse(audienceText) as Audience;
  const reachable = audienceProblem(settledAudience, false) === null;
  const estimate = useEstimate(settledAudience, reachable);

  function check(sending: boolean): boolean {
    const found: Errors = {};
    if (sending && !values.subject.trim()) found.subject = "Add a subject line.";
    if (sending && !hasContent(values.blocks)) found.blocks = "Add some content first.";
    if (sending) {
      const audience = audienceProblem(values.audience, options.campus_limited);
      if (audience) found.audience = audience;
    }
    const blocks = blockProblems(values.blocks, sending);
    setErrors(found);
    setProblems(blocks);
    return Object.keys(found).length === 0 && Object.keys(blocks).length === 0;
  }

  /** Saves what's on screen; a new newsletter gets its address without leaving the page. */
  async function persist(): Promise<Newsletter> {
    setFailure(null);
    try {
      const saved = await save.mutateAsync({ id: id || undefined, body: saveBody(values) });
      if (!id) {
        setId(saved.id);
        window.history.replaceState(null, "", `/newsletters/${saved.id}`);
      }
      setErrors({});
      setProblems({});
      return saved;
    } catch (error) {
      showFailure(error);
      throw error;
    }
  }

  function showFailure(error: unknown) {
    const found = errorsFrom(error);
    setErrors(found);
    if (error instanceof ApiError) setProblems(problemsFromApi(values.blocks, error.fieldErrors));
    if (Object.keys(found).length === 0) {
      setFailure(error instanceof Error ? error.message || FALLBACK_ERROR : FALLBACK_ERROR);
    }
  }

  async function saveDraft() {
    if (!check(false)) return;
    try {
      await persist();
      setNotice(status === "scheduled" ? "Saved. It’s still scheduled." : "Saved.");
    } catch {
      // shown by persist
    }
  }

  async function sendTest() {
    const { addresses, problem } = parseAddresses(testTo);
    setTestProblem(problem);
    if (problem || !check(true)) return;
    try {
      const saved = await persist();
      const result = await test.mutateAsync({ id: saved.id, to: addresses });
      setDialog(null);
      setNotice(`Test sent to ${result.sent_to.join(", ")}.`);
    } catch (error) {
      if (dialog === "test" && error instanceof ApiError && !error.fieldErrors.subject) {
        setTestProblem(error.message || FALLBACK_ERROR);
      }
    }
  }

  async function schedule() {
    const instant = scheduleInstant(when.date, when.time);
    const problem = scheduleProblem(instant, Date.now());
    setWhenProblem(problem);
    if (problem || !instant) return;
    try {
      const saved = await persist();
      const done = await act.mutateAsync({
        id: saved.id,
        action: "schedule",
        body: { scheduled_for: instant },
      });
      setStatus(done.status);
      setScheduledFor(done.scheduled_for);
      setDialog(null);
      setNotice(null);
    } catch (error) {
      setDialog(null);
      showFailure(error);
    }
  }

  async function unschedule() {
    try {
      const done = await act.mutateAsync({ id, action: "unschedule" });
      setStatus(done.status);
      setScheduledFor("");
    } catch (error) {
      showFailure(error);
    }
  }

  async function sendNow() {
    try {
      const saved = await persist();
      await act.mutateAsync({ id: saved.id, action: "send" });
      router.push(`/newsletters/${saved.id}?sent=1`);
    } catch (error) {
      setDialog(null);
      showFailure(error);
    }
  }

  const sendable = options.sending_on && options.may_send;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,40rem)]">
      <div className="flex flex-col gap-6">
        {!options.sending_on && (
          <Alert tone="warning" title="Newsletters can’t be sent yet">
            You can write and preview them. KenteEdu is still setting up the sending address.
          </Alert>
        )}
        {status === "scheduled" && scheduledFor && (
          <Alert
            tone="info"
            title={`Scheduled for ${shortDay(scheduledFor)} at ${clock(scheduledFor)}`}
          >
            <span className="flex flex-col items-start gap-2">
              Changes you save go out with it.
              <Button variant="outline" size="sm" loading={act.isPending} onClick={unschedule}>
                Cancel the schedule
              </Button>
            </span>
          </Alert>
        )}
        {failure && (
          <Alert tone="danger" role="alert">
            {failure}
          </Alert>
        )}
        {notice && (
          <Alert tone="success" role="status">
            {notice}
          </Alert>
        )}
        <section aria-labelledby="details-heading" className={card}>
          <h2 id="details-heading" className="font-display text-title text-ink">
            Details
          </h2>
          <div className="mt-4 flex flex-col gap-5">
            <Field
              id="newsletter-subject"
              label="Subject line"
              required
              error={errors.subject}
              hint="What people see in their inbox."
            >
              {(props) => (
                <Input
                  {...props}
                  maxLength={LIMITS.subject}
                  value={values.subject}
                  onChange={(event) => set({ subject: event.target.value })}
                />
              )}
            </Field>
            <Field
              id="newsletter-preheader"
              label="Preview text"
              optional
              error={errors.preheader}
              hint="The grey line after the subject in most inboxes."
            >
              {(props) => (
                <Input
                  {...props}
                  maxLength={LIMITS.preheader}
                  value={values.preheader}
                  onChange={(event) => set({ preheader: event.target.value })}
                />
              )}
            </Field>
            <Field
              id="newsletter-title"
              label="Name"
              optional
              error={errors.title}
              hint="For your list only, e.g. “December newsletter”. The subject is used if empty."
            >
              {(props) => (
                <Input
                  {...props}
                  maxLength={150}
                  value={values.title}
                  onChange={(event) => set({ title: event.target.value })}
                />
              )}
            </Field>
          </div>
        </section>

        <section aria-labelledby="content-heading" className={card}>
          <h2 id="content-heading" className="font-display text-title text-ink">
            Content
          </h2>
          {errors.blocks && (
            <p role="alert" className="mt-2 font-sans text-body-sm text-danger-ink">
              {errors.blocks}
            </p>
          )}
          <div className="mt-4">
            <BlockEditor
              blocks={values.blocks}
              onChange={(blocks) => set({ blocks })}
              images={images}
              problems={problems}
              onUpload={async (file) => {
                const image = await upload.mutateAsync(file);
                setUploaded((current) => ({ ...current, [image.id]: image }));
                return image;
              }}
            />
          </div>
        </section>

        <section aria-labelledby="audience-heading" className={card}>
          <h2 id="audience-heading" className="font-display text-title text-ink">
            Audience
          </h2>
          <div className="mt-4">
            <AudiencePanel
              audience={values.audience}
              options={options}
              error={errors.audience}
              onChange={(audience) => set({ audience })}
            />
          </div>
          <p className="mt-4 font-sans text-body-sm text-ink-soft">
            {reachable ? reachLine(estimate.data) : "Choose who gets it."}
          </p>
        </section>
      </div>

      <div className="flex flex-col gap-4 xl:sticky xl:top-6">
        <EmailPreview
          html={preview.data?.html}
          from={preview.data?.from || options.from}
          subject={values.subject}
          preheader={values.preheader}
          loading={preview.isFetching}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {id && (
            <Button
              variant="ghost"
              className="text-danger-ink sm:me-auto"
              loading={remove.isPending}
              loadingText="Deleting…"
              onClick={() => remove.mutate(id, { onSuccess: () => router.push("/newsletters") })}
            >
              Delete
            </Button>
          )}
          <Button
            variant="outline"
            loading={save.isPending && dialog === null}
            loadingText="Saving…"
            onClick={saveDraft}
          >
            Save
          </Button>
          <Button
            variant="outline"
            disabled={!options.sending_on}
            onClick={() => {
              setTestProblem(null);
              setDialog("test");
            }}
          >
            <FlaskConical aria-hidden="true" /> Send a test
          </Button>
          {sendable && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  if (!check(true)) return;
                  setWhenProblem(null);
                  setDialog("schedule");
                }}
              >
                <CalendarClock aria-hidden="true" /> Schedule
              </Button>
              <Button onClick={() => check(true) && setDialog("send")}>
                <Send aria-hidden="true" /> Send now
              </Button>
            </>
          )}
        </div>
        {!options.may_send && (
          <p className="text-end font-sans text-caption text-muted">
            Newsletters are sent by the office. You can write and test them.
          </p>
        )}
      </div>

      <Dialog
        open={dialog === "test"}
        onOpenChange={(open) => !busy && setDialog(open ? "test" : null)}
      >
        <DialogContent
          title="Send a test"
          description="A copy marked [Test], to check it in a real inbox. It isn’t counted in the figures."
        >
          <DialogBody>
            <Field
              id="newsletter-test-to"
              label="Send to"
              hint="Up to 5 addresses, separated by commas."
              error={testProblem ?? undefined}
            >
              {(props) => (
                <Textarea
                  {...props}
                  rows={2}
                  value={testTo}
                  onChange={(event) => setTestTo(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button loading={busy} loadingText="Sending…" onClick={sendTest}>
              Send the test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "schedule"}
        onOpenChange={(open) => !busy && setDialog(open ? "schedule" : null)}
      >
        <DialogContent
          title="Schedule this newsletter"
          description="It goes out at this time (your computer’s clock). You can change it or cancel until then."
        >
          <DialogBody>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="newsletter-date" label="Date" required error={whenProblem ?? undefined}>
                {(props) => (
                  <Input
                    {...props}
                    type="date"
                    value={when.date}
                    onChange={(event) => setWhen({ ...when, date: event.target.value })}
                  />
                )}
              </Field>
              <Field id="newsletter-time" label="Time" required>
                {(props) => (
                  <Input
                    {...props}
                    type="time"
                    value={when.time}
                    onChange={(event) => setWhen({ ...when, time: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <p className="mt-3 font-sans text-body-sm text-ink-soft">{reachLine(estimate.data)}</p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button loading={busy} loadingText="Scheduling…" onClick={schedule}>
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "send"}
        onOpenChange={(open) => !busy && setDialog(open ? "send" : null)}
      >
        <DialogContent
          title="Send this newsletter now?"
          description="It goes out straight away and can’t be called back."
        >
          <DialogBody>
            <p className="font-sans text-body-sm text-ink">{reachLine(estimate.data)}</p>
            <p className="mt-2 font-sans text-body-sm text-muted">
              Each copy has an unsubscribe link. People who unsubscribed before don’t get it.
            </p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button loading={busy} loadingText="Sending…" onClick={sendNow}>
              <Send aria-hidden="true" /> Send now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { Editor };
