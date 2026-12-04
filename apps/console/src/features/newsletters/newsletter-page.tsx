"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { EmailPreview } from "@repo/ui/email-preview";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import {
  RECIPIENT_FILTERS,
  STATUS_LABELS,
  STATUS_TONES,
  type NewsletterStats,
} from "@repo/ui/newsletter";
import { NewsletterFigures, TopLinks } from "@repo/ui/newsletter-report";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Copy, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { clock, shortDay } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";
import { useSearchBox } from "@/lib/use-search-box";

import {
  useDeleteNewsletter,
  useNewsletter,
  useNewsletterAction,
  useNewsletterOptions,
  usePreview,
  useRecipients,
  type Newsletter,
  type NewsletterOptions,
} from "./api";
import { Editor } from "./editor-page";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

const EMPTY_STATS: NewsletterStats = {
  sent: 0,
  delivered: 0,
  opened: 0,
  clicked: 0,
  bounced: 0,
  complained: 0,
  failed: 0,
  skipped: 0,
  waiting: 0,
  unsubscribed: 0,
  open_rate: null,
  click_rate: null,
};

function Recipients({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const show = params.get("show") ?? "";
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const list = useRecipients(id, {
    status: show || undefined,
    q: q || undefined,
    page: page || undefined,
  });
  const change = useCallback(
    (next: Record<string, string>) => {
      const search = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      const text = search.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  const apply = useCallback((value: string) => change({ q: value.trim(), page: "" }), [change]);
  const [typed, setTyped] = useSearchBox(q, apply);
  return (
    <section aria-labelledby="recipients-heading" className={card}>
      <h2 id="recipients-heading" className="font-display text-title text-ink">
        Who it went to
      </h2>
      <div className="mt-4 flex flex-col gap-3">
        <FilterChips
          label="Show"
          chips={RECIPIENT_FILTERS.map((item) => ({ value: item.value, label: item.label }))}
          value={show}
          onChange={(value) => change({ show: value, page: "" })}
        />
        <div className="relative max-w-sm">
          <label htmlFor="recipient-search" className="sr-only">
            Search by name or email
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="recipient-search"
            type="search"
            className="ps-11"
            placeholder="Name or email"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
      </div>
      {list.isPending ? (
        <Skeleton className="mt-4 h-60 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" className="mt-4">
          {list.error.message || FALLBACK_ERROR}
        </Alert>
      ) : list.data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">Nobody here.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-start font-sans">
              <caption className="sr-only">Recipients</caption>
              <thead className="border-b border-line text-start text-label text-muted">
                <tr>
                  <th scope="col" className={`${th} text-start`}>
                    Person
                  </th>
                  <th scope="col" className={`${th} text-start`}>
                    Status
                  </th>
                  <th scope="col" className={`${th} text-end`}>
                    Opens
                  </th>
                  <th scope="col" className={`${th} text-end`}>
                    Clicks
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.results.map((row) => (
                  <tr key={row.email} className="border-b border-line last:border-0">
                    <td className={td}>
                      <span className="block font-bold">{row.name || row.email}</span>
                      <span className="block text-caption text-muted">
                        {row.name ? row.email : ""}
                        {row.kind === "staff"
                          ? " · Staff"
                          : row.kind === "parent"
                            ? " · Parent"
                            : ""}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="block">{row.status_label}</span>
                      {row.unsubscribed_at && (
                        <span className="block text-caption text-danger-ink">Unsubscribed</span>
                      )}
                      {row.error && (
                        <span className="block text-caption text-muted">{row.error}</span>
                      )}
                    </td>
                    <td className={`${td} text-end tabular-nums`}>{row.opens}</td>
                    <td className={`${td} text-end tabular-nums`}>{row.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            className="mt-4"
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="people"
            onPageChange={(next) => change({ page: String(next) })}
          />
        </>
      )}
    </section>
  );
}

function Report({ item, options }: { item: Newsletter; options: NewsletterOptions }) {
  const router = useRouter();
  const { can } = useSession();
  const act = useNewsletterAction();
  const remove = useDeleteNewsletter();
  const preview = usePreview({
    subject: item.subject,
    preheader: item.preheader,
    blocks: item.blocks,
  });
  const stats = item.stats ?? EMPTY_STATS;
  const when = item.sent_at || item.started_at;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 font-sans text-body-sm text-ink-soft">
        <Badge tone={STATUS_TONES[item.status] ?? "neutral"}>
          {STATUS_LABELS[item.status] ?? item.status}
        </Badge>
        {when && (
          <span>{`${item.status === "sent" ? "Sent" : "Started"} ${shortDay(when)} at ${clock(when)}`}</span>
        )}
        {item.sent_by?.full_name && <span>{`by ${item.sent_by.full_name}`}</span>}
        {item.audience_tags.length > 0 && <span>{`To ${item.audience_tags.join(" · ")}`}</span>}
        <span className="flex flex-wrap gap-2 sm:ms-auto">
          {can("newsletters.manage") && (
            <Button
              variant="outline"
              size="sm"
              loading={act.isPending}
              onClick={() =>
                act.mutate(
                  { id: item.id, action: "duplicate" },
                  { onSuccess: (copy) => router.push(`/newsletters/${copy.id}`) },
                )
              }
            >
              <Copy aria-hidden="true" /> Duplicate
            </Button>
          )}
          {can("newsletters.manage") && item.status !== "sending" && (
            <Button
              variant="ghost"
              size="sm"
              className="text-danger-ink"
              loading={remove.isPending}
              onClick={() =>
                remove.mutate(item.id, { onSuccess: () => router.push("/newsletters") })
              }
            >
              Delete
            </Button>
          )}
        </span>
      </div>
      {item.status === "sending" && (
        <Alert tone="info" role="status" title="Going out now">
          {`${stats.sent.toLocaleString("en-GB")} of ${item.recipient_count.toLocaleString("en-GB")} handed to the mail service so far. This page keeps up.`}
        </Alert>
      )}
      {(act.isError || remove.isError) && (
        <Alert tone="danger" role="alert">
          {(act.error ?? remove.error)?.message || FALLBACK_ERROR}
        </Alert>
      )}
      <NewsletterFigures stats={stats} tracking={options.tracking_on} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,40rem)]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="links-heading" className={card}>
            <h2 id="links-heading" className="font-display text-title text-ink">
              Top links
            </h2>
            <div className="mt-4">
              <TopLinks links={item.top_links} />
            </div>
          </section>
          <Recipients id={item.id} />
        </div>
        <EmailPreview
          html={preview.data?.html}
          from={preview.data?.from || options.from}
          subject={item.subject}
          preheader={item.preheader}
          loading={preview.isFetching}
        />
      </div>
    </div>
  );
}

/** One newsletter: the builder while it's a draft or scheduled, the report once it's out.
 * `id` empty: a new one. */
export function NewsletterPage({ id = "" }: { id?: string }) {
  const options = useNewsletterOptions();
  const item = useNewsletter(id);
  const sent = item.data && !item.data.editable;
  return (
    <RequiresPermission
      permission={id ? "newsletters.view" : "newsletters.manage"}
      title="Newsletters"
    >
      <PageHeader
        eyebrow={`Communication / Newsletters / ${id ? (sent ? "Report" : "Edit") : "New"}`}
        title={id ? (item.data?.title ?? "Newsletter") : "New newsletter"}
        actions={
          <Button asChild variant="ghost">
            <Link href="/newsletters">All newsletters</Link>
          </Button>
        }
      />
      {options.isPending || (id && item.isPending) ? (
        <Skeleton className="h-[40rem] rounded-2xl" />
      ) : options.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t open newsletters">
          {options.error.message}
        </Alert>
      ) : id && item.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t open this newsletter">
          {item.error.message}
        </Alert>
      ) : item.data && sent ? (
        <Report item={item.data} options={options.data} />
      ) : (
        <Editor key={id || "new"} item={item.data ?? null} options={options.data} />
      )}
    </RequiresPermission>
  );
}
