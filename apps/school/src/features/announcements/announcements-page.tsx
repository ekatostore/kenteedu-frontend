"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { FileText, Paperclip, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { dayMonth, stamp } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import {
  useAnnouncements,
  useAnnouncementSide,
  useDeleteAnnouncement,
  useMarkAnnouncementRead,
  type Announcement,
} from "./api";
import { AUDIENCE_CHIPS, CHANNEL_LABELS, readLine } from "./announcements";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

export function RemoveDialog({
  item,
  onOpenChange,
  onDone,
}: {
  item: Announcement | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const remove = useDeleteAnnouncement();
  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) remove.reset();
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={item ? `Remove “${item.title}”?` : "Remove announcement"}
        description="It disappears from everyone’s feed. Messages already sent by SMS or email can’t be taken back."
      >
        <DialogBody>
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {remove.error.message || FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={remove.isPending}
            loadingText="Removing…"
            onClick={() =>
              item &&
              remove.mutate(item.id, {
                onSuccess: () => {
                  onDone(`“${item.title}” is removed.`);
                  onOpenChange(false);
                },
              })
            }
          >
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Post({
  item,
  canRemove,
  onRemove,
}: {
  item: Announcement;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  const read = readLine(item.reach);
  const file = item.attachment;
  return (
    <article aria-labelledby={`post-${item.id}`} className={card}>
      <header className="flex flex-wrap items-start gap-3">
        <Avatar name={item.author.full_name || item.author.label || "School"} />
        <div className="flex min-w-0 flex-1 flex-col font-sans">
          <span className="text-body font-bold text-ink">
            {item.author.full_name || "The school"}
          </span>
          <span className="text-body-sm text-ink-soft">
            {[item.author.label, item.sent_at ? stamp(item.sent_at) : ""]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {item.pinned && <Badge tone="accent">Pinned</Badge>}
          {item.audience_tags.map((tag) => (
            <Badge key={tag} tone="info">
              {tag}
            </Badge>
          ))}
          {!item.read && <Badge tone="success">New</Badge>}
        </div>
      </header>
      <h2 id={`post-${item.id}`} className="mt-4 font-display text-title text-ink">
        {item.title}
      </h2>
      <p className="mt-2 font-sans text-body whitespace-pre-line text-ink">{item.body}</p>
      {file && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => {
            setProblem(null);
            downloadFile(`v1/announcements/${item.id}/attachment/`, undefined, file.filename).catch(
              (failure: unknown) =>
                setProblem(
                  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR,
                ),
            );
          }}
        >
          {file.content_type === "application/pdf" ? (
            <FileText aria-hidden="true" />
          ) : (
            <Paperclip aria-hidden="true" />
          )}
          {file.filename}
        </Button>
      )}
      {problem && (
        <Alert tone="danger" role="alert" className="mt-3">
          {problem}
        </Alert>
      )}
      <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 font-sans text-body-sm text-ink-soft">
        <span>Sent via</span>
        {item.channels.map((channel) => (
          <span
            key={channel}
            className="rounded-full bg-surface-sunken px-3 py-1 text-caption font-bold text-ink"
          >
            {CHANNEL_LABELS[channel] ?? channel}
          </span>
        ))}
        <span className="ms-auto flex items-center gap-2">
          {read}
          {canRemove && (
            <Button variant="ghost" size="sm" className="text-danger-ink" onClick={onRemove}>
              <Trash2 aria-hidden="true" /> Remove
              <span className="sr-only">{` ${item.title}`}</span>
            </Button>
          )}
        </span>
      </footer>
    </article>
  );
}

function SidePanel() {
  const side = useAnnouncementSide();
  const data = side.data;
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="pending-heading" className={card}>
        <h2 id="pending-heading" className="font-display text-title text-ink">
          Scheduled & drafts
        </h2>
        {side.isPending ? (
          <Skeleton className="mt-4 h-24 rounded-xl" />
        ) : side.isError ? (
          <p className="mt-3 font-sans text-body-sm text-muted">{side.error.message}</p>
        ) : data && data.pending.length > 0 ? (
          <ul className="mt-3 flex flex-col">
            {data.pending.map((item) => (
              <li key={item.id} className="border-b border-line last:border-0">
                <Link
                  href={`/announcements/${item.id}/edit`}
                  className="hover-tint -mx-2 flex items-center gap-3 rounded-lg px-2 py-3 font-sans"
                >
                  <span className="min-w-0 flex-1 truncate text-body font-bold text-ink">
                    {item.title}
                  </span>
                  {item.status === "scheduled" && item.scheduled_for ? (
                    <Badge tone="info">{`Scheduled ${dayMonth(item.scheduled_for.slice(0, 10))}`}</Badge>
                  ) : item.status === "sending" ? (
                    <Badge tone="warning">Sending</Badge>
                  ) : (
                    <Badge tone="neutral">Draft</Badge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 font-sans text-body-sm text-muted">Nothing waiting.</p>
        )}
      </section>
      {data?.reach && (
        <section aria-labelledby="reach-heading" className={card}>
          <h2 id="reach-heading" className="font-display text-title text-ink">
            Reach
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 font-sans">
            <div>
              <dt className="text-body-sm text-muted">This month</dt>
              <dd className="text-body font-bold text-ink">{`${data.reach.sent_this_month} sent`}</dd>
            </div>
            <div>
              <dt className="text-body-sm text-muted">Average read rate</dt>
              <dd className="text-body font-bold text-ink">
                {data.reach.average_read_rate === null ? "—" : `${data.reach.average_read_rate}%`}
              </dd>
            </div>
            <div>
              <dt className="text-body-sm text-muted">SMS credits left</dt>
              <dd className="text-body font-bold text-ink">
                {data.reach.sms_credits === null
                  ? "—"
                  : data.reach.sms_credits.toLocaleString("en-GB")}
              </dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}

function Feed() {
  const { can, account } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const audience = params.get("audience") ?? "";
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const list = useAnnouncements({
    audience: audience || undefined,
    q: q || undefined,
    page: page || undefined,
  });
  const markRead = useMarkAnnouncementRead();
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const office = account.role.data_scope === "all" && can("announcements", "create");

  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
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

  // What's been on screen for a moment counts as read.
  const unread = (list.data?.results ?? []).filter((item) => !item.read).map((item) => item.id);
  const unreadKey = unread.join(",");
  const { mutate: mark } = markRead;
  useEffect(() => {
    if (!unreadKey) return;
    const timer = window.setTimeout(() => {
      for (const id of unreadKey.split(",")) mark(id);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [unreadKey, mark]);

  return (
    <div className="flex flex-col gap-5">
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <FilterChips
        label="Audience"
        chips={AUDIENCE_CHIPS.map((item) => ({ value: item.value, label: item.label }))}
        value={audience}
        onChange={(value) => change({ audience: value, page: "" })}
      />
      <div className="relative w-full sm:max-w-sm">
        <label htmlFor="announcement-search" className="sr-only">
          Search announcements
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
        />
        <Input
          id="announcement-search"
          type="search"
          className="ps-11"
          placeholder="Search announcements"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-5">
          {list.isPending ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : list.isError ? (
            <Alert tone="danger" role="alert" title="We couldn’t load the announcements">
              {list.error.message}
            </Alert>
          ) : list.data.results.length === 0 ? (
            <p className={`${card} text-center font-sans text-body-sm text-muted`}>
              {q || audience ? "No announcement matches." : "No announcements yet."}
            </p>
          ) : (
            <>
              {list.data.results.map((item) => (
                <Post
                  key={item.id}
                  item={item}
                  canRemove={office}
                  onRemove={() => setRemoving(item)}
                />
              ))}
              {list.data.total_pages > 1 && (
                <Pagination
                  page={list.data.page}
                  pageSize={list.data.page_size}
                  count={list.data.count}
                  totalPages={list.data.total_pages}
                  noun="announcements"
                  onPageChange={(next) => change({ page: String(next) })}
                />
              )}
            </>
          )}
        </div>
        {can("announcements", "create") && <SidePanel />}
      </div>
      <RemoveDialog
        item={removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        onDone={setNotice}
      />
    </div>
  );
}

/** Announcements feed (07/01). */
export function AnnouncementsPage() {
  const { can, account } = useSession();
  return (
    <>
      <PageHeader
        eyebrow="Communication / Announcements"
        title="Announcements"
        description="Share news with the whole school or specific groups."
        actions={
          <div className="flex flex-wrap gap-2">
            {can("announcements") && account.role.kind === "staff" && (
              <Button asChild variant="outline">
                <Link href="/announcements/templates">Message templates</Link>
              </Button>
            )}
            {can("announcements", "create") && (
              <Button asChild>
                <Link href="/announcements/new">
                  <Plus aria-hidden="true" /> New announcement
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <RequiresAccess module="announcements">
        <Feed />
      </RequiresAccess>
    </>
  );
}
