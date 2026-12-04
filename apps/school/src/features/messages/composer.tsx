"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FileText, Mic, Paperclip, Pencil, Reply, Send, Square, Trash2, X } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";

import { checkAttachment } from "@/features/announcements/announcements";
import { useSession } from "@/features/auth/session";
import { useSendTyping } from "@/features/live/live-provider";
import { FALLBACK_ERROR } from "@/lib/api";
import { bytes } from "@/lib/format";

import {
  uploadVoice,
  useEditMessage,
  useUploadChatFile,
  type ChatFile,
  type Message,
  type Thread,
} from "./api";
import {
  canSend,
  duration,
  insertMention,
  keptMentions,
  MESSAGE_LIMIT,
  mentionQuery,
  quoteText,
  VOICE_SECONDS,
} from "./messages";
import type { useSender } from "./sending";
import { canRecord, useRecorder } from "./voice";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

function VoiceBar({
  recorder,
  onSend,
}: {
  recorder: ReturnType<typeof useRecorder>;
  onSend: (blob: Blob, seconds: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const state = recorder.state;
  if (state.kind === "recording") {
    return (
      <div className="flex flex-1 items-center gap-3 rounded-lg border border-danger bg-danger-soft px-3 py-2 font-sans">
        <span aria-hidden="true" className="size-3 animate-pulse rounded-full bg-danger" />
        <span className="flex-1 text-body-sm text-danger-ink" role="status">
          Recording {duration(state.seconds)} / {duration(VOICE_SECONDS)}
        </span>
        <Button variant="ghost" size="icon" onClick={recorder.cancel}>
          <Trash2 aria-hidden="true" />
          <span className="sr-only">Cancel the recording</span>
        </Button>
        <Button size="icon" onClick={recorder.stop}>
          <Square aria-hidden="true" />
          <span className="sr-only">Stop recording</span>
        </Button>
      </div>
    );
  }
  if (state.kind !== "ready") return null;
  return (
    <div className="flex flex-1 flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-sunken px-3 py-2 font-sans">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- your own recording, to check */}
      <audio
        controls
        src={state.url}
        className="h-10 min-w-0 flex-1"
        aria-label="Your voice note"
      />
      <span className="text-caption text-muted">{duration(state.seconds)}</span>
      <Button variant="ghost" size="icon" onClick={recorder.reset} disabled={busy}>
        <Trash2 aria-hidden="true" />
        <span className="sr-only">Delete the recording</span>
      </Button>
      <Button
        loading={busy}
        loadingText="Sending…"
        onClick={() => {
          setBusy(true);
          void onSend(state.blob, state.seconds).finally(() => setBusy(false));
        }}
      >
        <Send aria-hidden="true" /> Send
      </Button>
    </div>
  );
}

let picks = 0;

/** A number for this choice of file, and its preview on this device (pictures only). */
function newPick(picked: File, image: boolean) {
  picks += 1;
  return { token: picks, url: image ? URL.createObjectURL(picked) : null };
}

export function Composer({
  thread,
  sender,
  replyTo,
  editing,
  onDone,
}: {
  thread: Thread;
  sender: ReturnType<typeof useSender>;
  replyTo: Message | null;
  editing: Message | null;
  onDone: () => void;
}) {
  const id = thread.conversation.id;
  const { account } = useSession();
  const upload = useUploadChatFile();
  const edit = useEditMessage(id);
  const recorder = useRecorder();
  const sendTyping = useSendTyping(id);
  const field = useRef<HTMLTextAreaElement>(null);
  const picking = useRef(0); // which chosen file an upload is for
  const listId = useId();
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [file, setFile] = useState<ChatFile | null>(null);
  // The file as chosen on this device: a preview at once, while it uploads.
  const [local, setLocal] = useState<{
    url: string | null;
    name: string;
    size: number;
    image: boolean;
  } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [caret, setCaret] = useState(0);
  const [active, setActive] = useState(0);
  const group = thread.conversation.kind === "group";

  // Starting an edit puts the message's text in the box (once per message).
  if (editing && editing.id !== editingId) {
    setEditingId(editing.id);
    setText(editing.body);
    setFile(null);
    setLocal(null);
  } else if (!editing && editingId) {
    setEditingId(null);
    setText("");
  }

  const query = group && !editing ? mentionQuery(text, caret) : null;
  const matches = query
    ? thread.people
        .filter(
          (person) =>
            person.id !== account.id &&
            person.full_name.toLowerCase().includes(query.query.toLowerCase()),
        )
        .slice(0, 6)
    : [];

  if (!thread.can_post) {
    const declined =
      thread.conversation.status === "declined" && thread.conversation.requested_by_me;
    return (
      <p className="border-t border-line p-4 text-center font-sans text-body-sm text-muted">
        {declined
          ? "Your message request wasn’t accepted. You can message the school office instead."
          : "Only the group’s admins can post here."}
      </p>
    );
  }

  function choose(person: { id: string; full_name: string }) {
    if (!query) return;
    const next = insertMention(text, query.start, caret, person.full_name);
    setText(next.text);
    setChosen({ ...chosen, [person.id]: person.full_name });
    setCaret(next.caret);
    window.requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(next.caret, next.caret);
    });
  }

  function submit() {
    if (editing) {
      if (!text.trim() && !editing.attachment) return;
      setProblem(null);
      edit.mutate(
        { message: editing.id, text: text.trim() },
        { onSuccess: onDone, onError: (failure) => setProblem(problemOf(failure)) },
      );
      return;
    }
    if (!canSend(text, file?.id ?? null)) return;
    const mentions = keptMentions(text, chosen);
    sender.send(
      {
        text: text.trim(),
        attachment: file?.id ?? null,
        reply_to: replyTo?.id ?? null,
        mentions,
      },
      {
        file,
        preview: local?.image ? local.url : null,
        reply: replyTo
          ? {
              id: replyTo.id,
              sender: replyTo.sender?.full_name ?? "",
              body: replyTo.body,
              content_type: replyTo.attachment?.content_type ?? "",
              deleted: false,
            }
          : null,
        mentions: mentions.map((person) => ({ id: person, full_name: chosen[person] ?? "" })),
      },
    );
    setText("");
    setFile(null);
    setLocal(null); // its preview now belongs to the message on its way
    setChosen({});
    setProblem(null);
    onDone();
  }

  /** Take the chosen file off (it isn't sent). */
  function removeFile() {
    picking.current = 0;
    if (local?.url) URL.revokeObjectURL(local.url);
    setLocal(null);
    setFile(null);
  }

  async function sendVoice(blob: Blob, seconds: number) {
    setProblem(null);
    try {
      const voice = await uploadVoice(blob, seconds);
      sender.send(
        { text: "", attachment: voice.id, reply_to: replyTo?.id ?? null, mentions: [] },
        { file: voice },
      );
      recorder.reset();
      onDone();
    } catch (failure) {
      setProblem(problemOf(failure));
    }
  }

  function attach(picked: File | undefined) {
    if (!picked) return;
    const wrong = checkAttachment(picked);
    setProblem(wrong);
    if (wrong) return;
    if (local?.url) URL.revokeObjectURL(local.url);
    const image = picked.type.startsWith("image/");
    const { token, url } = newPick(picked, image);
    picking.current = token;
    setFile(null);
    setLocal({
      url,
      name: picked.name,
      size: picked.size,
      image,
    });
    // Write the caption while it uploads.
    window.requestAnimationFrame(() => field.current?.focus());
    upload.mutate(picked, {
      onSuccess: (uploaded) => {
        // Only if it's still the file on screen (not removed or replaced meanwhile).
        if (picking.current === token) setFile(uploaded);
      },
      onError: (failure) => {
        if (picking.current !== token) return;
        setProblem(problemOf(failure));
        if (url) URL.revokeObjectURL(url);
        picking.current = 0;
        setLocal(null);
      },
    });
  }

  /** A picture pasted into the box, or dropped on the composer. */
  function pickFrom(files: FileList | null | undefined): boolean {
    const picked = Array.from(files ?? []).find((item) =>
      ["image/png", "image/jpeg", "application/pdf"].includes(item.type),
    );
    if (!picked || editing) return false;
    attach(picked);
    return true;
  }

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (matches.length > 0) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((active + step + matches.length) % matches.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const person = matches[Math.min(active, matches.length - 1)];
        if (person) choose(person);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setCaret(-1);
        return;
      }
    }
    if (event.key === "Escape" && (editing || replyTo)) {
      event.preventDefault();
      onDone();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  const recording = recorder.state.kind === "recording" || recorder.state.kind === "ready";
  const empty = !text.trim() && !file && !local;

  return (
    // Dropping a file is a shortcut: the attach button and pasting do the same with a keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      className="relative flex shrink-0 flex-col gap-2 border-t border-line p-2 sm:p-4"
      onDragOver={(event) => {
        if (!editing && event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (pickFrom(event.dataTransfer.files)) event.preventDefault();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {(problem || recorder.state.kind === "error") && (
        <Alert tone="danger" role="alert">
          {problem ?? (recorder.state.kind === "error" ? recorder.state.message : "")}
        </Alert>
      )}
      {(replyTo || editing) && (
        <div className="flex items-start gap-3 rounded-lg border-s-4 border-success bg-surface-sunken px-3 py-2 font-sans">
          {editing ? (
            <Pencil aria-hidden="true" className="mt-0.5 size-4 text-success" />
          ) : (
            <Reply aria-hidden="true" className="mt-0.5 size-4 text-success" />
          )}
          <span className="flex min-w-0 flex-1 flex-col text-body-sm">
            <span className="font-bold text-ink">
              {editing
                ? "Editing your message"
                : `Replying to ${replyTo?.mine ? "yourself" : (replyTo?.sender?.full_name ?? "")}`}
            </span>
            <span className="truncate text-ink-soft">
              {quoteText(
                (editing ?? replyTo)!.body,
                (editing ?? replyTo)!.attachment?.content_type ?? "",
                false,
              )}
            </span>
          </span>
          <button
            type="button"
            className="hover-tint inline-flex size-8 items-center justify-center rounded-full"
            onClick={onDone}
          >
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">{editing ? "Stop editing" : "Don’t reply"}</span>
          </button>
        </div>
      )}
      {local && (
        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-sunken p-2 font-sans">
          {local.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a preview of the chosen file
            <img
              src={local.url}
              alt=""
              className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
            />
          ) : (
            <span className="inline-flex size-20 shrink-0 items-center justify-center rounded-lg bg-surface-raised text-success sm:size-24">
              <FileText aria-hidden="true" className="size-8" />
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
            <span className="truncate text-body-sm font-bold text-ink">{local.name}</span>
            <span className="text-caption text-muted" role="status">
              {file ? bytes(local.size) : upload.isPending ? "Uploading…" : bytes(local.size)}
            </span>
            <span className="text-caption text-ink-soft">
              {local.image
                ? "Add a caption below, or send the photo as it is."
                : "Add a message below, or send the file as it is."}
            </span>
          </span>
          <button
            type="button"
            className="hover-tint inline-flex size-9 shrink-0 items-center justify-center rounded-full"
            onClick={removeFile}
          >
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">{local.image ? "Remove the photo" : "Remove the file"}</span>
          </button>
        </div>
      )}
      {matches.length > 0 && (
        <div
          id={listId}
          role="listbox"
          aria-label="People to mention"
          className="absolute bottom-full left-2 z-10 mb-1 flex w-[min(18rem,calc(100%-1rem))] flex-col rounded-xl border border-line bg-surface-raised p-1.5 font-sans shadow-md"
        >
          {matches.map((person, index) => (
            <div
              key={person.id}
              id={`${listId}-${person.id}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              className={cn(
                "flex min-h-11 cursor-pointer flex-col justify-center rounded-lg px-3 text-body-sm",
                index === active ? "bg-surface-muted" : "",
              )}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(person);
              }}
            >
              <span className="font-bold text-ink">{person.full_name}</span>
              {person.description && (
                <span className="text-caption text-muted">{person.description}</span>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2">
        {recording ? (
          <VoiceBar recorder={recorder} onSend={sendVoice} />
        ) : (
          <>
            {!editing && (
              <label
                htmlFor={`${listId}-file`}
                className="hover-tint inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-success has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-success"
              >
                <Paperclip aria-hidden="true" className="size-5" />
                <span className="sr-only">
                  {upload.isPending ? "Uploading…" : "Attach a photo or PDF"}
                </span>
                <input
                  id={`${listId}-file`}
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
            <label htmlFor={`${listId}-text`} className="sr-only">
              {editing ? "Edit your message" : "Message"}
            </label>
            <textarea
              ref={field}
              id={`${listId}-text`}
              rows={1}
              maxLength={MESSAGE_LIMIT}
              placeholder={
                local
                  ? local.image
                    ? "Add a caption…"
                    : "Add a message…"
                  : group
                    ? "Write a message… (@ to mention)"
                    : "Write a message…"
              }
              onPaste={(event) => {
                if (pickFrom(event.clipboardData?.files)) event.preventDefault();
              }}
              role={group ? "combobox" : undefined}
              aria-expanded={group ? matches.length > 0 : undefined}
              aria-controls={group && matches.length > 0 ? listId : undefined}
              aria-autocomplete={group ? "list" : undefined}
              aria-activedescendant={
                matches.length > 0 && matches[active]
                  ? `${listId}-${matches[active].id}`
                  : undefined
              }
              className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-lg border border-field bg-surface-raised px-4 py-2.5 font-sans text-body text-ink placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-success"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setCaret(event.target.selectionStart ?? event.target.value.length);
                setActive(0);
                if (event.target.value.trim()) sendTyping();
              }}
              onSelect={(event) => setCaret(event.currentTarget.selectionStart ?? 0)}
              onKeyDown={keys}
            />
            {empty && !editing && canRecord() ? (
              <Button type="button" size="icon" onClick={() => void recorder.start()}>
                <Mic aria-hidden="true" />
                <span className="sr-only">Record a voice note</span>
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={(empty && !editing) || upload.isPending || (!!local && !file)}
                loading={edit.isPending}
              >
                <Send aria-hidden="true" />
                <span className="sr-only">{editing ? "Save the change" : "Send"}</span>
              </Button>
            )}
          </>
        )}
      </div>
    </form>
  );
}
