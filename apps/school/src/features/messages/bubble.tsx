"use client";

import { ApiError } from "@repo/api";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Flag,
  Forward,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Reply,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import { buildUrl, FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { bytes, clock } from "@/lib/format";

import type { Message } from "./api";
import { canEdit, duration, quoteText, REACTIONS, receiptLabel, segments } from "./messages";
import type { SendState } from "./sending";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

export interface BubbleActions {
  reply: (message: Message) => void;
  edit: (message: Message) => void;
  remove: (message: Message) => void;
  react: (message: Message, emoji: string) => void;
  forward: (message: Message) => void;
  report: (message: Message) => void;
  pin: (message: Message | null) => void;
  view: (message: Message) => void;
  jump: (id: string) => void;
  retry: (clientId: string) => void;
  discard: (clientId: string) => void;
}

const ON_WALLPAPER =
  "in-data-[wallpaper-tone=dark]:text-on-dark in-data-[wallpaper-tone=dark]:[text-shadow:0_1px_2px_rgb(0_0_0/0.55)]";

function Ticks({
  item,
  group,
  sending,
}: {
  item: Message;
  group: boolean;
  sending?: { state: SendState; problem?: string };
}) {
  if (sending?.state === "sending") {
    return (
      <span className="inline-flex items-center" title="Sending">
        <Clock aria-hidden="true" className="size-3.5" />
        <span className="sr-only">, sending</span>
      </span>
    );
  }
  if (sending?.state === "waiting") {
    return (
      <span className="inline-flex items-center gap-1">
        <Clock aria-hidden="true" className="size-3.5" />
        Waiting for a connection
      </span>
    );
  }
  if (sending?.state === "failed") return null;
  const label = receiptLabel(item.receipt, group);
  if (!item.receipt) return null;
  const Icon = item.receipt.state === "sent" ? Check : CheckCheck;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        item.receipt.state === "read" &&
          "text-success in-data-[wallpaper-tone=dark]:text-[#86e0a8]",
      )}
      title={label}
    >
      <Icon
        aria-hidden="true"
        className="size-4"
        strokeWidth={item.receipt.state === "read" ? 2.75 : 2}
      />
      {group && item.receipt.of > 1 && item.receipt.read > 0 && item.receipt.state !== "read" && (
        <span aria-hidden="true">{item.receipt.read}</span>
      )}
      <span className="sr-only">, {label.toLowerCase()}</span>
    </span>
  );
}

function Picture({
  item,
  conversation,
  onOpen,
  preview,
}: {
  item: Message;
  conversation: string;
  onOpen: () => void;
  preview?: string | null;
}) {
  const file = item.attachment!;
  const pending = item.id.startsWith("pending:");
  const ratio = file.width && file.height ? file.width / file.height : 4 / 3;
  const src = pending
    ? (preview ?? null)
    : String(
        buildUrl(`v1/messages/${conversation}/messages/${item.id}/attachment/`, { size: "thumb" }),
      );
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={pending}
      className="block overflow-hidden rounded-xl bg-surface-sunken focus-visible:outline-3 focus-visible:outline-success"
      style={{ width: "min(16rem, 60vw)", aspectRatio: String(ratio) }}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- served by the API, behind sign-in
        <img
          src={src}
          alt={
            item.body ? `Photo: ${item.body}` : `Photo from ${item.sender?.full_name ?? "someone"}`
          }
          loading="lazy"
          className="size-full object-cover"
        />
      )}
      <span className="sr-only">Open the photo</span>
    </button>
  );
}

function Voice({ item, conversation }: { item: Message; conversation: string }) {
  const file = item.attachment!;
  if (item.id.startsWith("pending:")) {
    return <span className="text-body-sm">🎤 Voice note · {duration(file.duration ?? 0)}</span>;
  }
  return (
    <span className="flex flex-col gap-1">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption -- a voice note has no transcript */}
      <audio
        controls
        preload="none"
        src={String(buildUrl(`v1/messages/${conversation}/messages/${item.id}/attachment/`))}
        className="h-10 w-64 max-w-full"
        aria-label={`Voice note from ${item.sender?.full_name ?? "someone"}, ${duration(file.duration ?? 0)}`}
      />
      <span className="text-caption opacity-80">Voice note · {duration(file.duration ?? 0)}</span>
    </span>
  );
}

function Body({ item }: { item: Message }) {
  const names = item.mentions.map((mention) => mention.full_name);
  return (
    <>
      {segments(item.body, names).map((part, index) =>
        part.kind === "link" ? (
          <a
            key={index}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="break-all underline"
          >
            {part.text}
          </a>
        ) : part.kind === "mention" ? (
          <strong key={index} className="font-bold">
            {part.text}
          </strong>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function Bubble({
  item,
  conversation,
  group,
  canPin,
  pinned,
  sending,
  actions,
  highlighted,
}: {
  item: Message;
  conversation: string;
  group: boolean;
  canPin: boolean;
  pinned: boolean;
  sending?: { state: SendState; problem?: string; preview?: string | null };
  actions: BubbleActions;
  highlighted?: boolean;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (item.system) {
    return (
      <p
        id={`message-${item.id}`}
        className="self-center rounded-full bg-surface-sunken px-3 py-1 text-center font-sans text-caption text-ink-soft"
      >
        {item.body}
      </p>
    );
  }
  const file = item.attachment;
  const kind = file?.content_type ?? "";
  const sender = item.sender?.full_name ?? "Someone";
  const pending = item.id.startsWith("pending:");
  const failed = sending?.state === "failed";
  const mine = item.mine;

  const menu = !pending && !item.deleted && (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "hover-tint inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted",
          ON_WALLPAPER,
          "opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:data-[state=open]:opacity-100",
        )}
      >
        <MoreHorizontal aria-hidden="true" className="size-5" />
        <span className="sr-only">Actions for this message</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={mine ? "end" : "start"} collisionPadding={8}>
        <div
          role="group"
          aria-label="React"
          className="grid max-w-[calc(100vw-2rem)] grid-cols-8 gap-0.5 px-1 pb-1"
        >
          {REACTIONS.map((emoji) => (
            <DropdownMenuItem
              key={emoji}
              className="text-xl min-h-10 justify-center px-1.5"
              onSelect={() => actions.react(item, emoji)}
              aria-label={`React ${emoji}`}
            >
              {emoji}
            </DropdownMenuItem>
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => actions.reply(item)}>
          <Reply aria-hidden="true" /> Reply
        </DropdownMenuItem>
        {item.body && (
          <DropdownMenuItem
            onSelect={() => {
              void navigator.clipboard?.writeText(item.body).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1_500);
              });
            }}
          >
            <Copy aria-hidden="true" /> Copy text
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => actions.forward(item)}>
          <Forward aria-hidden="true" /> Forward
        </DropdownMenuItem>
        {canPin && (
          <DropdownMenuItem onSelect={() => actions.pin(pinned ? null : item)}>
            {pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
            {pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
        )}
        {canEdit(item) && !kind.startsWith("audio/") && (
          <DropdownMenuItem onSelect={() => actions.edit(item)}>
            <Pencil aria-hidden="true" /> {kind.startsWith("image/") ? "Edit caption" : "Edit"}
          </DropdownMenuItem>
        )}
        {item.can_delete && (
          <DropdownMenuItem tone="danger" onSelect={() => actions.remove(item)}>
            <Trash2 aria-hidden="true" /> Delete for everyone
          </DropdownMenuItem>
        )}
        {!mine && (
          <DropdownMenuItem tone="danger" onSelect={() => actions.report(item)}>
            <Flag aria-hidden="true" /> Report to the school
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div
      id={`message-${item.id}`}
      className={cn(
        "group flex max-w-[88%] flex-col gap-1 sm:max-w-[72%] xl:max-w-[min(72%,42rem)]",
        mine ? "items-end self-end" : "items-start self-start",
      )}
    >
      {group && !mine && (
        <span className={cn("px-1 font-sans text-caption font-bold text-ink-soft", ON_WALLPAPER)}>
          {sender}
        </span>
      )}
      <div className={cn("flex items-center gap-1", mine && "flex-row-reverse")}>
        <div
          className={cn(
            "flex min-w-0 flex-col gap-2 rounded-2xl px-4 py-3 font-sans text-body break-words whitespace-pre-line transition-shadow",
            mine ? "bg-brand text-on-dark" : "border border-line bg-surface-raised text-ink",
            item.deleted && "italic opacity-80",
            failed && "opacity-70",
            highlighted && "ring-4 ring-accent",
          )}
        >
          {item.forwarded && !item.deleted && (
            <span className="inline-flex items-center gap-1 text-caption opacity-80">
              <Forward aria-hidden="true" className="size-3.5" /> Forwarded
            </span>
          )}
          {item.reply_to && (
            <button
              type="button"
              onClick={() => actions.jump(item.reply_to!.id)}
              className={cn(
                "flex flex-col rounded-lg border-s-4 px-3 py-1.5 text-start text-body-sm",
                mine ? "border-on-dark/60 bg-white/10" : "border-success bg-surface-sunken",
              )}
            >
              <span className="font-bold">{item.reply_to.sender}</span>
              <span className="line-clamp-2 opacity-90">
                {quoteText(item.reply_to.body, item.reply_to.content_type, item.reply_to.deleted)}
              </span>
              <span className="sr-only">Show the message this replies to</span>
            </button>
          )}
          {item.deleted ? (
            <span>This message was deleted</span>
          ) : (
            <>
              {file && kind.startsWith("image/") && (
                <Picture
                  item={item}
                  conversation={conversation}
                  onOpen={() => actions.view(item)}
                />
              )}
              {file && kind.startsWith("audio/") && (
                <Voice item={item} conversation={conversation} />
              )}
              {item.body && (
                <span>
                  <Body item={item} />
                </span>
              )}
              {file && !kind.startsWith("image/") && !kind.startsWith("audio/") && (
                <button
                  type="button"
                  disabled={pending}
                  className={cn(
                    "flex items-center gap-2 text-body-sm font-bold underline",
                    mine ? "text-on-dark" : "text-success",
                  )}
                  onClick={() => {
                    setProblem(null);
                    downloadFile(
                      `v1/messages/${conversation}/messages/${item.id}/attachment/`,
                      undefined,
                      file.filename,
                    ).catch((failure: unknown) => setProblem(problemOf(failure)));
                  }}
                >
                  <Paperclip aria-hidden="true" className="size-4" />
                  {`${file.filename} (${bytes(file.size)})`}
                </button>
              )}
              {item.link_preview && (
                <a
                  href={item.link_preview.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className={cn(
                    "flex flex-col gap-0.5 rounded-lg border-s-4 px-3 py-2 text-body-sm no-underline",
                    mine ? "border-on-dark/60 bg-white/10" : "border-accent bg-surface-sunken",
                  )}
                >
                  {item.link_preview.site && (
                    <span className="text-caption uppercase opacity-80">
                      {item.link_preview.site}
                    </span>
                  )}
                  <span className="font-bold">{item.link_preview.title}</span>
                  {item.link_preview.description && (
                    <span className="line-clamp-2 opacity-90">{item.link_preview.description}</span>
                  )}
                </a>
              )}
            </>
          )}
        </div>
        {menu}
      </div>
      {item.reactions.length > 0 && (
        <div className={cn("-mt-2 flex flex-wrap gap-1 px-2", mine && "justify-end")}>
          {item.reactions.map((reaction) => (
            <button
              key={reaction.emoji}
              type="button"
              onClick={() => actions.react(item, reaction.emoji)}
              title={reaction.people.join(", ")}
              aria-pressed={reaction.mine}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-sans text-caption",
                reaction.mine
                  ? "border-success bg-success-soft text-success-ink"
                  : "border-line bg-surface-raised text-ink",
              )}
            >
              <span aria-hidden="true">{reaction.emoji}</span>
              {reaction.count}
              <span className="sr-only">
                {` reacted ${reaction.emoji}: ${reaction.people.join(", ")}`}
                {reaction.mine ? ". Press to take yours off" : ""}
              </span>
            </button>
          ))}
        </div>
      )}
      <span
        className={cn(
          "inline-flex flex-wrap items-center gap-1.5 px-1 font-sans text-caption text-muted",
          ON_WALLPAPER,
        )}
      >
        {pinned && <Pin aria-label="Pinned" className="size-3.5" />}
        <span>{clock(item.created_at)}</span>
        {item.edited && !item.deleted && <span>· edited</span>}
        <span className="sr-only">{mine ? ", sent by you" : `, from ${sender}`}</span>
        {mine && <Ticks item={item} group={group} sending={sending} />}
        {copied && <span role="status">Copied</span>}
      </span>
      {failed && item.client_id && (
        <span className="flex flex-wrap items-center gap-2 font-sans text-caption text-danger-ink in-data-[wallpaper-tone=dark]:text-[#ffb3a8]">
          <AlertCircle aria-hidden="true" className="size-4" />
          {sending?.problem ?? "Not sent."}
          <button
            type="button"
            className="inline-flex items-center gap-1 font-bold underline"
            onClick={() => actions.retry(item.client_id!)}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" /> Try again
          </button>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => actions.discard(item.client_id!)}
          >
            Delete
          </button>
        </span>
      )}
      {problem && (
        <span className="font-sans text-caption text-danger-ink in-data-[wallpaper-tone=dark]:text-[#ffb3a8]">
          {problem}
        </span>
      )}
    </div>
  );
}
