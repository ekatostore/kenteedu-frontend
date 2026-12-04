"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  BellOff,
  BellRing,
  Clock3,
  MoreVertical,
  Pin,
  Search,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useTyping } from "@/features/live/live-provider";
import { FALLBACK_ERROR } from "@/lib/api";
import { clock, dayHeading } from "@/lib/format";

import {
  fetchAround,
  fetchOlder,
  useAnswerRequest,
  useConversationSearch,
  useConversationSettings,
  useDeleteMessage,
  usePin,
  usePresence,
  useReact,
  useThread,
  type Message,
  type Thread,
} from "./api";
import { Bubble, type BubbleActions } from "./bubble";
import { Composer } from "./composer";
import { ForwardDialog, ImageViewer, ReportDialog } from "./message-dialogs";
import {
  firstUnread,
  groupByDay,
  mergeMessages,
  MUTE_CHOICES,
  PAGE,
  presenceText,
  typingText,
} from "./messages";
import { PeopleDialog } from "./people-dialog";
import { usePendingMessages, useSender } from "./sending";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const NEAR_BOTTOM = 120; // px

/** Where an element sits inside a scrolling box, in the box's own scroll coordinates. */
function offsetIn(box: HTMLElement, element: HTMLElement): number {
  return element.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
}

function Header({
  thread,
  onPeople,
  onSearch,
}: {
  thread: Thread;
  onPeople: () => void;
  onSearch: () => void;
}) {
  const conversation = thread.conversation;
  const direct = conversation.kind === "direct";
  const typing = useTyping(conversation.id);
  const presence = usePresence(conversation.id, direct);
  const settings = useConversationSettings(conversation.id);
  const shown = presence.data ? presence.data.presence : thread.presence;
  const online = direct && !!shown?.online;
  const line = typing.length
    ? typingText(typing)
    : direct
      ? presenceText(shown, clock) || conversation.subtitle
      : conversation.subtitle;

  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-line p-2 sm:gap-3 sm:p-4">
      <Link
        href="/messages"
        className="hover-tint inline-flex size-11 items-center justify-center rounded-lg lg:hidden"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        <span className="sr-only">All conversations</span>
      </Link>
      <Avatar name={conversation.title} />
      <div className="flex min-w-0 flex-1 flex-col font-sans">
        <h2 className="flex items-center gap-1.5 truncate text-body font-bold text-ink">
          {conversation.title}
          {conversation.muted && <BellOff aria-label="Muted" className="size-4 text-muted" />}
        </h2>
        <p
          className={cn(
            "flex items-center gap-1.5 text-caption sm:text-body-sm",
            typing.length || online ? "text-success" : "text-ink-soft",
          )}
          aria-live="polite"
        >
          {/* Online: a small dot beside the word, not on the picture. */}
          {online && !typing.length && (
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
          )}
          <span className="line-clamp-2 min-w-0">{line}</span>
        </p>
      </div>
      <Button variant="ghost" size="icon" onClick={onSearch}>
        <Search aria-hidden="true" />
        <span className="sr-only">Search this conversation</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreVertical aria-hidden="true" />
            <span className="sr-only">Conversation options</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onPeople}>
            <Users aria-hidden="true" /> {direct ? "Contact info" : "People in this group"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {conversation.muted ? (
            <DropdownMenuItem onSelect={() => settings.mutate({ mute: "off" })}>
              <BellRing aria-hidden="true" /> Unmute
            </DropdownMenuItem>
          ) : (
            MUTE_CHOICES.map((choice) => (
              <DropdownMenuItem
                key={choice.value}
                onSelect={() => settings.mutate({ mute: choice.value })}
              >
                <BellOff aria-hidden="true" /> Mute {choice.label.toLowerCase()}
              </DropdownMenuItem>
            ))
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => settings.mutate({ archived: !conversation.archived })}>
            {conversation.archived ? (
              <>
                <ArchiveRestore aria-hidden="true" /> Move out of the archive
              </>
            ) : (
              <>
                <Archive aria-hidden="true" /> Archive
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function SearchPanel({
  id,
  onJump,
  onClose,
}: {
  id: string;
  onJump: (message: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const found = useConversationSearch(id, q);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => box.current?.focus(), []);
  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-line bg-surface p-3">
      <div className="flex items-center gap-2">
        <label htmlFor={`search-${id}`} className="sr-only">
          Search this conversation
        </label>
        <Input
          id={`search-${id}`}
          ref={box}
          type="search"
          placeholder="Search this conversation"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X aria-hidden="true" />
          <span className="sr-only">Close the search</span>
        </Button>
      </div>
      {q.trim().length >= 2 && (
        <ul
          className="flex max-h-[min(14rem,30dvh)] flex-col overflow-y-auto overscroll-contain font-sans"
          aria-label="Messages found"
        >
          {found.data?.results.length === 0 && (
            <li className="p-3 text-body-sm text-muted">No message matches.</li>
          )}
          {found.data?.results.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                className="hover-tint flex w-full flex-col rounded-lg px-3 py-2 text-start"
                onClick={() => onJump(hit.id)}
              >
                <span className="text-caption text-muted">
                  {hit.sender} · {dayHeading(hit.created_at)} {clock(hit.created_at)}
                </span>
                <span className="line-clamp-2 text-body-sm text-ink">{hit.body}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestBanner({ thread }: { thread: Thread }) {
  const answer = useAnswerRequest(thread.conversation.id);
  const router = useRouter();
  const conversation = thread.conversation;
  if (conversation.status === "accepted") return null;
  if (conversation.requested_by_me) {
    if (conversation.status === "declined") return null; // the composer says so
    return (
      <Alert tone="info" className="m-3 shrink-0">
        {`${conversation.title} will see your message when they accept your request.`}
      </Alert>
    );
  }
  if (conversation.status === "declined") return null;
  return (
    <div className="m-3 flex shrink-0 flex-col gap-3 rounded-xl border border-line bg-surface-sunken p-4 font-sans">
      <p className="text-body text-ink">
        <strong>{conversation.title}</strong> wants to message you. They won’t know you’ve read it
        until you accept. Replying accepts it too.
      </p>
      {answer.error && (
        <Alert tone="danger" role="alert">
          {problemOf(answer.error)}
        </Alert>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          loading={answer.isPending && answer.variables === true}
          onClick={() =>
            // Accepted: it joins your conversations (out of the requests list).
            answer.mutate(true, {
              onSuccess: () => router.replace(`/messages/${conversation.id}`),
            })
          }
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          loading={answer.isPending && answer.variables === false}
          onClick={() => answer.mutate(false)}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

export function Conversation({ id, jumpTo = "" }: { id: string; jumpTo?: string }) {
  const confirm = useConfirm();
  const thread = useThread(id);
  const data = thread.data;
  const pending = usePendingMessages(id);
  const sender = useSender(id, data?.conversation.title ?? "");
  const react = useReact(id);
  const remove = useDeleteMessage(id);
  const pin = usePin(id);
  const [older, setOlder] = useState<Message[]>([]);
  const [more, setMore] = useState<boolean | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [people, setPeople] = useState(false);
  const [searching, setSearching] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [reporting, setReporting] = useState<Message | null>(null);
  const [viewing, setViewing] = useState<Message | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  // Where you'd read up to when you opened it: the "New messages" line stays put.
  const [openedAt, setOpenedAt] = useState<string | null | undefined>(undefined);
  if (openedAt === undefined && data) setOpenedAt(data.last_read_at ?? null);
  const scroller = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  const shown = data ? mergeMessages(older, data.messages, pending.messages) : [];
  const lastId = shown.at(-1)?.id ?? "";
  const hasMore = more ?? (data ? data.messages.length >= PAGE : false);
  const unreadAt = firstUnread(shown, openedAt);
  const unreadId = unreadAt >= 0 ? shown[unreadAt]?.id : undefined;
  const newBelow = atBottom ? 0 : Math.max(0, shown.length - seenCount);

  // First time: to the "New messages" line, or the bottom. Afterwards: follow new messages
  // while you're at the bottom; otherwise the "jump to latest" button counts them.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box || !lastId) return;
    if (!placed.current) {
      placed.current = true;
      const line = box.querySelector<HTMLElement>("[data-new-messages]");
      if (line) box.scrollTop = Math.max(0, offsetIn(box, line) - 80);
      else box.scrollTop = box.scrollHeight;
      return;
    }
    if (atBottom) box.scrollTop = box.scrollHeight;
  }, [lastId, atBottom]);

  const jumpRef = useRef(jump);
  useLayoutEffect(() => {
    jumpRef.current = jump;
  });

  // Opened from a search result: show that message.
  const jumped = useRef("");
  const ready = !!data;
  useEffect(() => {
    if (!ready || !jumpTo || jumped.current === jumpTo) return;
    jumped.current = jumpTo;
    placed.current = true;
    const timer = window.setTimeout(() => void jumpRef.current(jumpTo), 50);
    return () => window.clearTimeout(timer);
  }, [ready, jumpTo]);

  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => setHighlight(null), 2_000);
    return () => window.clearTimeout(timer);
  }, [highlight]);

  function onScroll() {
    const box = scroller.current;
    if (!box) return;
    const bottom = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM;
    if (bottom !== atBottom) {
      setAtBottom(bottom);
      setSeenCount(shown.length);
    }
  }

  function toLatest() {
    const box = scroller.current;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
    setAtBottom(true);
  }

  async function loadOlder() {
    const first = shown[0];
    if (!first) return;
    setLoadingOlder(true);
    setProblem(null);
    try {
      const page = await fetchOlder(id, first.id);
      setOlder((current) => mergeMessages(page.messages, current));
      setMore(page.messages.length >= PAGE);
    } catch (failure) {
      setProblem(problemOf(failure));
    } finally {
      setLoadingOlder(false);
    }
  }

  async function jump(message: string) {
    const show = () => {
      const box = scroller.current;
      const element = document.getElementById(`message-${message}`);
      if (!box || !element) return false;
      // Only the message list scrolls: scrollIntoView would also move the page and the
      // frame around it.
      const top = offsetIn(box, element) - (box.clientHeight - element.offsetHeight) / 2;
      box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      setHighlight(message);
      return true;
    };
    if (show()) return;
    try {
      const page = await fetchAround(id, message);
      setOlder(page.messages);
      setMore(true);
      window.requestAnimationFrame(() => window.requestAnimationFrame(show));
    } catch (failure) {
      setProblem(problemOf(failure));
    }
  }

  if (thread.isPending) return <Skeleton className="m-4 h-96 rounded-xl" />;
  if (thread.isError || !data) {
    return (
      <div className="p-6">
        <Alert tone="danger" role="alert" title="We couldn’t open this conversation">
          {thread.error?.message ?? FALLBACK_ERROR}
        </Alert>
      </div>
    );
  }
  const group = data.conversation.kind === "group";
  const pinnedId = data.pinned?.id ?? null;

  const actions: BubbleActions = {
    reply: (message) => {
      setEditing(null);
      setReplyTo(message);
    },
    edit: (message) => {
      setReplyTo(null);
      setEditing(message);
    },
    remove: async (message) => {
      const sure = await confirm({
        title: "Delete this message for everyone?",
        description: "Everyone in the conversation sees “This message was deleted” in its place.",
        confirmLabel: "Delete for everyone",
      });
      if (!sure) return;
      setProblem(null);
      remove.mutate(message.id, { onError: (failure) => setProblem(problemOf(failure)) });
    },
    react: (message, emoji) =>
      react.mutate(
        { message: message.id, emoji },
        { onError: (failure) => setProblem(problemOf(failure)) },
      ),
    forward: setForwarding,
    report: setReporting,
    pin: (message) =>
      pin.mutate(message?.id ?? null, { onError: (failure) => setProblem(problemOf(failure)) }),
    view: setViewing,
    jump: (message) => void jump(message),
    retry: sender.retry,
    discard: sender.discard,
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header
        thread={data}
        onPeople={() => setPeople(true)}
        onSearch={() => setSearching(!searching)}
      />
      {searching && (
        <SearchPanel
          id={id}
          onClose={() => setSearching(false)}
          onJump={(message) => void jump(message)}
        />
      )}
      {data.pinned && (
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 py-2 font-sans">
          <Pin aria-hidden="true" className="size-4 shrink-0 text-success" />
          <button
            type="button"
            className="flex min-w-0 flex-1 flex-col text-start"
            onClick={() => void jump(data.pinned!.id)}
          >
            <span className="text-caption font-bold text-success">Pinned message</span>
            <span className="truncate text-body-sm text-ink">{data.pinned.body}</span>
          </button>
          {data.can_pin && (
            <Button variant="ghost" size="icon" onClick={() => actions.pin(null)}>
              <X aria-hidden="true" />
              <span className="sr-only">Unpin</span>
            </Button>
          )}
        </div>
      )}
      <RequestBanner thread={data} />
      {data.office_hours && (
        <p className="flex shrink-0 items-start gap-2 border-b border-line bg-info-soft px-4 py-2 font-sans text-body-sm text-info-ink">
          <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Office hours:</strong> {data.office_hours}
          </span>
        </p>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scroller}
          role="log"
          aria-label={`Messages with ${data.conversation.title}`}
          onScroll={onScroll}
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-surface p-3 sm:p-4"
        >
          {hasMore && (
            <Button
              variant="ghost"
              size="sm"
              className="self-center"
              loading={loadingOlder}
              loadingText="Loading…"
              onClick={() => void loadOlder()}
            >
              Show earlier messages
            </Button>
          )}
          {problem && (
            <Alert tone="danger" role="alert">
              {problem}
            </Alert>
          )}
          {shown.length === 0 ? (
            <p className="m-auto font-sans text-body-sm text-muted">No messages yet. Say hello.</p>
          ) : (
            groupByDay(shown, dayHeading).map((day) => (
              <section key={day.heading} aria-label={day.heading} className="flex flex-col gap-3">
                <p className="sticky top-0 z-[1] self-center rounded-full bg-surface-raised px-3 py-1 font-sans text-caption text-ink-soft shadow-sm">
                  {day.heading}
                </p>
                {day.items.map((item) => (
                  <div key={item.id} className="contents">
                    {item.id === unreadId && (
                      <p
                        data-new-messages
                        className="flex items-center gap-3 font-sans text-caption font-bold text-success-ink"
                      >
                        <span aria-hidden="true" className="h-px flex-1 bg-success" />
                        New messages
                        <span aria-hidden="true" className="h-px flex-1 bg-success" />
                      </p>
                    )}
                    <Bubble
                      item={item}
                      conversation={id}
                      group={group}
                      canPin={data.can_pin}
                      pinned={item.id === pinnedId}
                      sending={pending.state[item.id]}
                      actions={actions}
                      highlighted={item.id === highlight}
                    />
                  </div>
                ))}
              </section>
            ))
          )}
        </div>
        {!atBottom && (
          <Button
            variant="outline"
            size="sm"
            className="absolute right-4 bottom-4 rounded-full shadow-md"
            onClick={toLatest}
          >
            <ArrowDown aria-hidden="true" />
            {newBelow > 0 ? `${newBelow} new` : "Latest"}
            <span className="sr-only"> — go to the latest message</span>
          </Button>
        )}
      </div>
      <Composer
        thread={data}
        sender={sender}
        replyTo={replyTo}
        editing={editing}
        onDone={() => {
          setReplyTo(null);
          setEditing(null);
          setAtBottom(true);
        }}
      />
      <PeopleDialog thread={data} open={people} onOpenChange={setPeople} />
      <ForwardDialog conversation={id} message={forwarding} onClose={() => setForwarding(null)} />
      <ReportDialog conversation={id} message={reporting} onClose={() => setReporting(null)} />
      <ImageViewer conversation={id} message={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
