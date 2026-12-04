"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { Check, Plus, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useDeleteTemplate,
  usePreview,
  useSaveTemplate,
  useSendTest,
  useTemplates,
  type Template,
} from "./api";
import {
  CHANNEL_NAMES,
  channelsLabel,
  draftFrom,
  draftProblems,
  insertAt,
  TEMPLATE_LIMITS,
  templateChanges,
  type TemplateDraft,
} from "./templates";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
type Tab = "sms" | "email" | "app";
type TextKey = "sms_text" | "email_subject" | "email_text" | "app_text";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function useSettled(value: string, delay = 400): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function NewTemplateDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (template: Template) => void;
}) {
  const save = useSaveTemplate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          save.reset();
          setName("");
          setError(undefined);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="New template"
        description="A school template is sent by hand, from an announcement. Automatic messages are the system templates in the list."
      >
        <form
          id="new-template-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("Give the template a name.");
              return;
            }
            save.mutate(
              { changes: { name: name.trim(), channels: ["sms"] } },
              {
                onSuccess: (made) => {
                  onDone(made);
                  onOpenChange(false);
                  setName("");
                },
              },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {message(save.error)}
              </Alert>
            )}
            <Field id="new-template-name" label="Template name" required error={error}>
              {(props) => (
                <Input
                  {...props}
                  maxLength={TEMPLATE_LIMITS.name}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError(undefined);
                  }}
                />
              )}
            </Field>
          </DialogBody>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            type="submit"
            form="new-template-form"
            loading={save.isPending}
            loadingText="Creating…"
          >
            Create template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Editor({
  template,
  allowed,
  canEdit,
  onDeleted,
}: {
  template: Template;
  allowed: string[];
  canEdit: boolean;
  onDeleted: (name: string) => void;
}) {
  const save = useSaveTemplate();
  const remove = useDeleteTemplate();
  const test = useSendTest();
  const [draft, setDraft] = useState<TemplateDraft>(() => draftFrom(template));
  const [tab, setTab] = useState<Tab>("sms");
  const [notice, setNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof TemplateDraft, string>>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const boxes = useRef<Partial<Record<TextKey, HTMLTextAreaElement | HTMLInputElement | null>>>({});
  const [focused, setFocused] = useState<TextKey>("sms_text");
  const changes = templateChanges(template, draft);
  const dirty = Object.keys(changes).length > 0;
  const shownText =
    tab === "sms"
      ? draft.sms_text
      : tab === "app"
        ? draft.app_text
        : `${draft.email_subject}\n\n${draft.email_text}`;
  const preview = usePreview(useSettled(shownText));
  const smsInfo = usePreview(useSettled(draft.sms_text)).data?.sms_info;
  const set = (next: Partial<TemplateDraft>) => {
    setNotice(null);
    setDraft((current) => ({ ...current, ...next }));
  };

  function insert(token: string) {
    const key: TextKey =
      tab === "sms"
        ? "sms_text"
        : tab === "app"
          ? "app_text"
          : focused === "email_subject"
            ? "email_subject"
            : "email_text";
    const box = boxes.current?.[key];
    const result = insertAt(
      draft[key],
      `{${token}}`,
      box?.selectionStart ?? null,
      box?.selectionEnd ?? null,
    );
    set({ [key]: result.value.slice(0, TEMPLATE_LIMITS[key]) });
    window.requestAnimationFrame(() => {
      box?.focus();
      box?.setSelectionRange(result.cursor, result.cursor);
    });
  }

  function submit() {
    const problems = draftProblems(draft, allowed);
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;
    save.mutate(
      { id: template.id, changes },
      {
        onSuccess: () => setNotice("Template saved."),
        onError: (failure) => {
          if (failure instanceof ApiError) {
            const found: Partial<Record<keyof TemplateDraft, string>> = {};
            for (const [key, messages] of Object.entries(failure.fieldErrors)) {
              if (key in draft && messages[0]) found[key as keyof TemplateDraft] = messages[0];
            }
            setFieldErrors(found);
          }
        },
      },
    );
  }

  const textField = (key: TextKey, label: string, rows: number) => (
    <Field id={`template-${key}`} label={label} error={fieldErrors[key]}>
      {(props) =>
        rows === 1 ? (
          <Input
            {...props}
            ref={(node) => {
              if (boxes.current) boxes.current[key] = node;
            }}
            readOnly={!canEdit}
            maxLength={TEMPLATE_LIMITS[key]}
            value={draft[key]}
            onFocus={() => setFocused(key)}
            onChange={(event) => set({ [key]: event.target.value })}
          />
        ) : (
          <Textarea
            {...props}
            ref={(node) => {
              if (boxes.current) boxes.current[key] = node;
            }}
            rows={rows}
            readOnly={!canEdit}
            maxLength={TEMPLATE_LIMITS[key]}
            value={draft[key]}
            onFocus={() => setFocused(key)}
            onChange={(event) => set({ [key]: event.target.value })}
          />
        )
      }
    </Field>
  );

  return (
    <section aria-labelledby="editor-heading" className={cn(card, "flex flex-col gap-5")}>
      <h2 id="editor-heading" className="font-display text-title text-ink">
        {canEdit ? "Edit template" : template.name}
      </h2>
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      {(save.isError || remove.isError || test.isError) &&
        Object.keys(fieldErrors).length === 0 && (
          <Alert tone="danger" role="alert">
            {message(save.error ?? remove.error ?? test.error)}
          </Alert>
        )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="template-name" label="Template name" error={fieldErrors.name}>
          {(props) => (
            <Input
              {...props}
              readOnly={!canEdit}
              maxLength={TEMPLATE_LIMITS.name}
              value={draft.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          )}
        </Field>
        <Field id="template-when" label="Sent when">
          {(props) => <Input {...props} readOnly value={template.sent_when} />}
        </Field>
      </div>
      {canEdit && (
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
          <legend className="mb-2 font-sans text-label text-ink-soft">Sends by</legend>
          {(["sms", "email", "app"] as const).map((channel) => (
            <Checkbox
              key={channel}
              checked={draft.channels.includes(channel)}
              onChange={(event) =>
                set({
                  channels: event.target.checked
                    ? [...draft.channels, channel]
                    : draft.channels.filter((item) => item !== channel),
                })
              }
              label={CHANNEL_NAMES[channel] ?? channel}
            />
          ))}
        </fieldset>
      )}
      <div role="tablist" aria-label="Message" className="flex gap-2 border-b border-line">
        {(["sms", "email", "app"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`template-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`template-panel-${key}`}
            className={cn(
              "-mb-px min-h-12 border-b-2 px-3 font-sans text-body",
              tab === key
                ? "border-accent font-bold text-ink"
                : "border-transparent text-muted hover:text-ink",
            )}
            onClick={() => setTab(key)}
          >
            {CHANNEL_NAMES[key]}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`template-panel-${tab}`}
        aria-labelledby={`template-tab-${tab}`}
        className="flex flex-col gap-4"
      >
        {tab === "sms" && (
          <>
            {textField("sms_text", "SMS text", 4)}
            {smsInfo && (
              <p className="-mt-2 font-sans text-caption text-muted">{`${smsInfo.characters} / ${smsInfo.limit} characters · ${smsInfo.parts} SMS (with sample values)`}</p>
            )}
          </>
        )}
        {tab === "email" && (
          <>
            {textField("email_subject", "Subject", 1)}
            {textField("email_text", "Email text", 8)}
          </>
        )}
        {tab === "app" && textField("app_text", "App message", 3)}
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
            <span>Insert:</span>
            {allowed.map((name) => (
              <button
                key={name}
                type="button"
                className="hover-tint rounded-lg border border-dashed border-accent-line px-2.5 py-1 font-bold text-success"
                onClick={() => insert(name)}
              >
                {`{${name}}`}
              </button>
            ))}
          </div>
        )}
        <div className="rounded-xl bg-surface-sunken p-4 font-sans">
          <p className="text-micro font-bold tracking-[0.08em] text-muted uppercase">Preview</p>
          <p className="mt-1 text-body whitespace-pre-line text-ink">
            {preview.data?.preview || "—"}
          </p>
        </div>
      </div>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          {template.system && (
            <Checkbox
              checked={draft.auto}
              onChange={(event) => set({ auto: event.target.checked })}
              label="Send automatically"
            />
          )}
          <div className="ms-auto flex flex-wrap gap-2">
            {!template.system &&
              (confirmDelete ? (
                <Button
                  variant="danger"
                  loading={remove.isPending}
                  loadingText="Deleting…"
                  onClick={() =>
                    remove.mutate(template.id, { onSuccess: () => onDeleted(template.name) })
                  }
                >
                  Yes, delete it
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="text-danger-ink"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 aria-hidden="true" /> Delete
                </Button>
              ))}
            {tab !== "app" && (
              <Button
                variant="outline"
                disabled={dirty}
                title={dirty ? "Save first: the test uses the saved template." : undefined}
                loading={test.isPending}
                loadingText="Sending…"
                onClick={() =>
                  test.mutate(
                    { id: template.id, channel: tab },
                    {
                      onSuccess: (result) =>
                        setNotice(
                          `Test ${tab === "sms" ? "SMS" : "email"} sent to ${result.sent_to}.`,
                        ),
                    },
                  )
                }
              >
                <Send aria-hidden="true" /> Send test to me
              </Button>
            )}
            <Button
              disabled={!dirty}
              loading={save.isPending}
              loadingText="Saving…"
              onClick={submit}
            >
              <Check aria-hidden="true" /> Save template
            </Button>
          </div>
        </div>
      )}
      {canEdit && dirty && tab !== "app" && (
        <p className="font-sans text-caption text-muted">
          Save first to send a test: it uses the saved template.
        </p>
      )}
    </section>
  );
}

function Templates() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const list = useTemplates();
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canEdit = can("settings", "edit");
  const templates = list.data?.results ?? [];
  const chosenId = params.get("template") ?? templates[0]?.id ?? "";
  const chosen = templates.find((item) => item.id === chosenId) ?? templates[0];
  const choose = (id: string) => router.replace(`${pathname}?template=${id}`, { scroll: false });

  return (
    <>
      <PageHeader
        eyebrow="Communication / Templates"
        title="Message templates"
        description="Automatic SMS, email and app messages."
        actions={
          canEdit ? (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" /> New template
            </Button>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-5">
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {!canEdit && (
          <Alert tone="info">
            Only people who can change the school’s settings can edit templates.
          </Alert>
        )}
        {list.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : list.isError ? (
          <Alert tone="danger" role="alert" title="We couldn’t load the templates">
            {list.error.message}
          </Alert>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <nav aria-labelledby="templates-heading" className={card}>
              <h2 id="templates-heading" className="font-display text-title text-ink">
                Templates
              </h2>
              <ul className="mt-4 flex flex-col gap-1">
                {templates.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`${pathname}?template=${item.id}`}
                      replace
                      scroll={false}
                      aria-current={item.id === chosen?.id ? "true" : undefined}
                      className={cn(
                        "hover-tint flex items-center gap-3 rounded-xl px-4 py-3 font-sans",
                        item.id === chosen?.id && "bg-accent-soft",
                      )}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body font-bold text-ink">{item.name}</span>
                        <span className="text-caption text-ink-soft">
                          {channelsLabel(item.channels) || "No channels"}
                        </span>
                      </span>
                      {item.system && item.auto && <Badge tone="info">Auto</Badge>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {chosen ? (
              <Editor
                key={chosen.id}
                template={chosen}
                allowed={chosen.placeholders}
                canEdit={canEdit}
                onDeleted={(name) => {
                  setNotice(`${name} is deleted.`);
                  router.replace(pathname, { scroll: false });
                }}
              />
            ) : (
              <p className={`${card} font-sans text-body-sm text-muted`}>No templates yet.</p>
            )}
          </div>
        )}
      </div>
      <NewTemplateDialog
        open={creating}
        onOpenChange={setCreating}
        onDone={(made) => {
          setNotice(`${made.name} is created.`);
          choose(made.id);
        }}
      />
    </>
  );
}

/** Message templates (07/06). */
export function TemplatesPage() {
  return (
    <RequiresAccess module="announcements">
      <Templates />
    </RequiresAccess>
  );
}
