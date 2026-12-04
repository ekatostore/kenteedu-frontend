"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Archive, ArrowLeft, BellOff, Flag, Inbox, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { useTyping } from "@/features/live/live-provider";
import { useUnreadCounts } from "@/features/notifications/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { clock, dayHeading, when } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useConversations, useMessageSearch, type Conversation as Item } from "./api";
import { Conversation } from "./conversation";
import { isTab, MESSAGE_TABS, typingText } from "./messages";
import { NewMessageDialog } from "./new-message-dialog";

function Row({ item, selected, keep }: { item: Item; selected: boolean; keep: string }) {
  const typing = useTyping(item.id);
  const waiting = item.status === "request" && item.requested_by_me;
  return (
    <li>
      <Link
        href={`/messages/${item.id}${keep ? `?${keep}` : ""}`}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "hover-tint flex items-start gap-3 rounded-xl px-3 py-3 font-sans",
          selected && "bg-accent-soft",
        )}
      >
        <Avatar name={item.title} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5 truncate text-body font-bold text-ink">
            <span className="truncate">{item.title}</span>
            {item.muted && <BellOff aria-label="Muted" className="size-3.5 shrink-0 text-muted" />}
          </span>
          {typing.length > 0 ? (
            <span className="truncate text-body-sm text-success">{typingText(typing)}</span>
          ) : (
            <span
              className={cn(
                "truncate text-body-sm",
                item.unread > 0 ? "font-bold text-ink" : "text-ink-soft",
              )}
            >
              {item.last_message || item.subtitle}
            </span>
          )}
          {waiting && <span className="text-caption text-muted">Waiting for them to accept</span>}
          {item.status === "declined" && item.requested_by_me && (
            <span className="text-caption text-danger-ink">Request not accepted</span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          {item.last_message_at && (
            <span className={cn("text-caption", item.unread > 0 ? "text-success" : "text-muted")}>
              {when(item.last_message_at)}
            </span>
          )}
          {item.unread > 0 && (
            <span
              className={cn(
                "min-w-6 rounded-full px-1.5 text-center text-caption font-bold text-white",
                item.muted ? "bg-muted" : "bg-success",
              )}
            >
              {item.unread}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

function Found({ q }: { q: string }) {
  const found = useMessageSearch(q);
  const hits = found.data?.results ?? [];
  if (q.trim().length < 2 || hits.length === 0) return null;
  return (
    <section aria-label="Messages found" className="flex flex-col gap-1">
      <h3 className="px-3 pt-2 font-sans text-caption font-bold tracking-wide text-muted uppercase">
        Messages
      </h3>
      <ul className="flex flex-col gap-1">
        {hits.map((hit) => (
          <li key={hit.id}>
            <Link
              href={`/messages/${hit.conversation?.id}?q=${encodeURIComponent(q)}&message=${hit.id}`}
              className="hover-tint flex flex-col rounded-xl px-3 py-2 font-sans"
            >
              <span className="flex justify-between gap-2 text-caption text-muted">
                <span className="truncate font-bold text-ink">{hit.conversation?.title}</span>
                <span className="shrink-0">
                  {dayHeading(hit.created_at)} {clock(hit.created_at)}
                </span>
              </span>
              <span className="line-clamp-2 text-body-sm text-ink-soft">
                {hit.sender}: {hit.body}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Conversations({ current }: { current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { account } = useSession();
  const counts = useUnreadCounts();
  const raw = params.get("tab");
  const tab = isTab(raw) ? raw : "all";
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const list = useConversations({
    tab: tab === "all" ? undefined : tab,
    q: q || undefined,
    page: page || undefined,
  });
  const keepParams = new URLSearchParams(params.toString());
  keepParams.delete("message");
  const keep = keepParams.toString();
  const requests = counts.data?.message_requests ?? 0;
  const special = tab === "archived" || tab === "requests";

  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      query.delete("message");
      for (const [key, value] of Object.entries(next)) {
        if (value && !(key === "tab" && value === "all")) query.set(key, value);
        else query.delete(key);
      }
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const applySearch = useCallback(
    (value: string) => change({ q: value.trim(), page: "" }),
    [change],
  );
  const [search, setSearch] = useSearchBox(q, applySearch);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
      <div className="relative">
        <label htmlFor="message-search" className="sr-only">
          Search messages
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
        />
        <Input
          id="message-search"
          type="search"
          className="ps-11"
          placeholder="Search names and messages"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {special ? (
        <div className="flex items-center gap-2 font-sans">
          <Button variant="ghost" size="sm" onClick={() => change({ tab: "all", page: "" })}>
            <ArrowLeft aria-hidden="true" /> All conversations
          </Button>
          <h2 className="text-body font-bold text-ink">
            {tab === "archived" ? "Archived" : "Message requests"}
          </h2>
        </div>
      ) : (
        <>
          <FilterChips
            label="Show"
            chips={MESSAGE_TABS.map((item) => ({ value: item.value, label: item.label }))}
            value={tab}
            onChange={(value) => change({ tab: value, page: "" })}
          />
          <div className="flex flex-wrap gap-2">
            {account.role.kind === "staff" && requests > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => change({ tab: "requests", page: "" })}
              >
                <Inbox aria-hidden="true" /> Message requests
                <Badge tone="warning">{requests}</Badge>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => change({ tab: "archived", page: "" })}>
              <Archive aria-hidden="true" /> Archived
            </Button>
          </div>
        </>
      )}
      {tab === "requests" && (
        <p className="font-sans text-body-sm text-muted">
          First messages from parents and students. They won’t know you’ve read them until you
          accept.
        </p>
      )}
      {list.isPending ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert">
          {list.error.message}
        </Alert>
      ) : (
        <>
          {list.data.results.length === 0 ? (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              {q
                ? "No conversation matches."
                : tab === "archived"
                  ? "Nothing archived."
                  : tab === "requests"
                    ? "No message requests."
                    : tab === "unread"
                      ? "You’re all caught up."
                      : "No conversations yet."}
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {list.data.results.map((item) => (
                <Row key={item.id} item={item} selected={item.id === current} keep={keep} />
              ))}
            </ul>
          )}
          {list.data.total_pages > 1 && (
            <Pagination
              page={list.data.page}
              pageSize={list.data.page_size}
              count={list.data.count}
              totalPages={list.data.total_pages}
              noun="conversations"
              onPageChange={(next) => change({ page: String(next) })}
            />
          )}
          <Found q={q} />
        </>
      )}
    </div>
  );
}

function Messages({ id }: { id: string }) {
  const { can } = useSession();
  const params = useSearchParams();
  const [composing, setComposing] = useState(false);
  return (
    <>
      {/* On a phone or tablet an open conversation takes the screen (its header has a back
          button); the page heading comes back with the list. */}
      <div className={cn(id && "hidden lg:block")}>
        <PageHeader
          eyebrow="Communication / Messages"
          title="Messages"
          description="Private conversations between staff, parents and students."
          actions={
            <>
              {can("messages", "delete") && (
                <Button variant="outline" asChild>
                  <Link href="/messages/reports">
                    <Flag aria-hidden="true" /> Reports
                  </Link>
                </Button>
              )}
              {can("messages", "create") && (
                <Button onClick={() => setComposing(true)}>
                  <Plus aria-hidden="true" /> New message
                </Button>
              )}
            </>
          }
        />
      </div>
      {/* One screen tall at most: the list and the conversation scroll inside it, and the
          composer stays in view. overflow-clip (not hidden): nothing can scroll the frame. */}
      <div
        data-messages-frame
        className={cn(
          "grid min-h-[26rem] grid-rows-[minmax(0,1fr)] overflow-clip rounded-2xl border border-line bg-surface-raised",
          "h-[calc(100dvh-8.5rem)] sm:h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-18.5rem)] lg:max-h-[60rem]",
          "lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)]",
        )}
      >
        <div
          className={cn("flex min-h-0 flex-col border-line lg:border-e", id && "hidden lg:flex")}
        >
          <Conversations current={id} />
        </div>
        <div className={cn("flex min-h-0 min-w-0 flex-col", !id && "hidden lg:flex")}>
          {id ? (
            <Conversation key={id} id={id} jumpTo={params.get("message") ?? ""} />
          ) : (
            <p className="m-auto p-8 text-center font-sans text-body-sm text-muted">
              Choose a conversation, or start a new one.
            </p>
          )}
        </div>
      </div>
      <NewMessageDialog open={composing} onOpenChange={setComposing} />
    </>
  );
}

/** Messages & chat (07/04, C1): the optional Messaging module. */
export function MessagesPage({ id = "" }: { id?: string }) {
  return (
    <RequiresAccess module="messages">
      <Messages id={id} />
    </RequiresAccess>
  );
}
