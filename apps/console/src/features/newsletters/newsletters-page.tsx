"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Input } from "@repo/ui/input";
import { percent, STATUS_LABELS, STATUS_TONES } from "@repo/ui/newsletter";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { clock, shortDay } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";
import { useSearchBox } from "@/lib/use-search-box";

import {
  useNewsletterOptions,
  useNewsletters,
  useResubscribe,
  useUnsubscribed,
  type NewsletterRow,
  type Unsubscribed,
} from "./api";
import { rowDate } from "./newsletters";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";
const th = "px-3 py-3 font-bold";
const td = "px-3 py-3 align-middle text-body-sm text-ink";

const TABS = [
  { key: "", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "scheduled", label: "Scheduled" },
  { key: "sent", label: "Sent" },
  { key: "unsubscribed", label: "Unsubscribed" },
] as const;

function useAddress() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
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
  return { params, change };
}

function SearchBox({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative min-w-56 flex-1 sm:max-w-sm">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
      />
      <Input
        id={id}
        type="search"
        className="ps-11"
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function Table({ rows, tracking }: { rows: NewsletterRow[]; tracking: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[48rem] text-start font-sans">
        <caption className="sr-only">Newsletters</caption>
        <thead className="border-b border-line text-label text-muted">
          <tr>
            <th scope="col" className={`${th} text-start`}>
              Newsletter
            </th>
            <th scope="col" className={`${th} text-start`}>
              Status
            </th>
            <th scope="col" className={`${th} text-start`}>
              When
            </th>
            <th scope="col" className={`${th} text-end`}>
              Sent to
            </th>
            <th scope="col" className={`${th} text-end`}>
              Opened
            </th>
            <th scope="col" className={`${th} text-end`}>
              Clicked
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const date = rowDate(row);
            const out = row.status === "sent" || row.status === "sending";
            return (
              <tr key={row.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <Link
                    href={`/newsletters/${row.id}`}
                    className="font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {row.title}
                  </Link>
                  <span className="block text-caption text-muted">
                    {[row.subject, ...row.audience_tags].filter(Boolean).join(" · ")}
                  </span>
                </td>
                <td className={td}>
                  <Badge tone={STATUS_TONES[row.status] ?? "neutral"}>
                    {STATUS_LABELS[row.status] ?? row.status}
                  </Badge>
                </td>
                <td className={td}>
                  {date.value ? (
                    <>
                      <span className="block text-caption text-muted">{date.label}</span>
                      {`${shortDay(date.value)} ${clock(date.value)}`}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={`${td} text-end tabular-nums`}>
                  {out ? (row.stats?.sent ?? 0).toLocaleString("en-GB") : "—"}
                </td>
                <td className={`${td} text-end tabular-nums`}>
                  {out && tracking ? percent(row.stats?.open_rate) : "—"}
                </td>
                <td className={`${td} text-end tabular-nums`}>
                  {out && tracking ? percent(row.stats?.click_rate) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function List({ status, tracking }: { status: string; tracking: boolean }) {
  const { params, change } = useAddress();
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const list = useNewsletters({
    status: status || undefined,
    q: q || undefined,
    page: page || undefined,
  });
  const apply = useCallback((value: string) => change({ q: value.trim(), page: "" }), [change]);
  const [typed, setTyped] = useSearchBox(q, apply);
  return (
    <section aria-label="Newsletters" className={card}>
      <SearchBox
        id="newsletter-search"
        label="Search by name or subject"
        value={typed}
        onChange={setTyped}
      />
      {list.isPending ? (
        <Skeleton className="mt-4 h-60 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" className="mt-4">
          {list.error.message || FALLBACK_ERROR}
        </Alert>
      ) : list.data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">
          {q ? "No newsletter matches." : "No newsletters here yet."}
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <Table rows={list.data.results} tracking={tracking} />
          <Pagination
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="newsletters"
            onPageChange={(next) => change({ page: String(next) })}
          />
        </div>
      )}
    </section>
  );
}

function UnsubscribedList() {
  const { can } = useSession();
  const { params, change } = useAddress();
  const q = params.get("q") ?? "";
  const page = params.get("page") ?? "";
  const list = useUnsubscribed({ q: q || undefined, page: page || undefined });
  const resubscribe = useResubscribe();
  const [asking, setAsking] = useState<Unsubscribed | null>(null);
  const apply = useCallback((value: string) => change({ q: value.trim(), page: "" }), [change]);
  const [typed, setTyped] = useSearchBox(q, apply);
  return (
    <section aria-label="Unsubscribed" className={card}>
      <p className="mb-4 font-sans text-body-sm text-ink-soft">
        These addresses don’t get KenteEdu newsletters: people who unsubscribed, marked one as spam,
        or whose address doesn’t work. They still get messages about their school’s account and
        billing.
      </p>
      <SearchBox
        id="unsubscribed-search"
        label="Search by email or name"
        value={typed}
        onChange={setTyped}
      />
      {list.isPending ? (
        <Skeleton className="mt-4 h-40 rounded-xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" className="mt-4">
          {list.error.message || FALLBACK_ERROR}
        </Alert>
      ) : list.data.results.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">
          Nobody has unsubscribed.
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-start font-sans">
              <caption className="sr-only">Unsubscribed addresses</caption>
              <thead className="border-b border-line text-label text-muted">
                <tr>
                  <th scope="col" className={`${th} text-start`}>
                    Email
                  </th>
                  <th scope="col" className={`${th} text-start`}>
                    Why
                  </th>
                  <th scope="col" className={`${th} text-start`}>
                    Since
                  </th>
                  <th scope="col" className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.results.map((row) => (
                  <tr key={row.email} className="border-b border-line last:border-0">
                    <td className={td}>
                      <span className="block font-bold">{row.email}</span>
                      {row.name && (
                        <span className="block text-caption text-muted">{row.name}</span>
                      )}
                    </td>
                    <td className={td}>{row.reason_label}</td>
                    <td className={td}>{row.at ? shortDay(row.at) : "—"}</td>
                    <td className={`${td} text-end`}>
                      {can("newsletters.manage") && (
                        <Button variant="ghost" size="sm" onClick={() => setAsking(row)}>
                          Send to them again
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={list.data.page}
            pageSize={list.data.page_size}
            count={list.data.count}
            totalPages={list.data.total_pages}
            noun="addresses"
            onPageChange={(next) => change({ page: String(next) })}
          />
        </div>
      )}
      <Dialog
        open={asking !== null}
        onOpenChange={(open) => !open && !resubscribe.isPending && setAsking(null)}
      >
        <DialogContent
          title="Send newsletters to this address again?"
          description={
            asking?.reason === "unsubscribed"
              ? `${asking.email} asked not to get newsletters. Only do this if they’ve asked to get them again.`
              : `${asking?.email ?? ""} was taken off because of a problem. Newsletters may fail again.`
          }
        >
          <DialogBody>
            {resubscribe.isError && (
              <Alert tone="danger" role="alert">
                {resubscribe.error.message || FALLBACK_ERROR}
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" disabled={resubscribe.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              loading={resubscribe.isPending}
              onClick={() =>
                asking && resubscribe.mutate(asking.email, { onSuccess: () => setAsking(null) })
              }
            >
              Send to them again
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Newsletters: KenteEdu's emails to school admins, with their figures. */
export function NewslettersPage() {
  const { can } = useSession();
  const { params } = useAddress();
  const tab = params.get("tab") ?? "";
  const options = useNewsletterOptions();
  return (
    <RequiresPermission permission="newsletters.view" title="Newsletters">
      <PageHeader
        eyebrow="Communication / Newsletters"
        title="Newsletters"
        description="Emails to the schools’ admins, with who opened them and what they clicked."
        actions={
          can("newsletters.manage") ? (
            <Button asChild>
              <Link href="/newsletters/new">
                <Plus aria-hidden="true" /> New newsletter
              </Link>
            </Button>
          ) : undefined
        }
      />
      {options.data && !options.data.sending_on && (
        <Alert tone="warning" className="mb-6" title="Newsletters can’t be sent yet">
          You can write and preview them. Set NEWSLETTER_FROM_EMAIL on the API (its own Resend
          subdomain) to send.
        </Alert>
      )}
      <nav aria-label="Newsletters" className="tab-strip mb-6">
        <ul className="flex min-w-max gap-2">
          {TABS.map((item) => (
            <li key={item.key}>
              <Link
                href={item.key ? `/newsletters?tab=${item.key}` : "/newsletters"}
                aria-current={item.key === tab ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                  item.key === tab
                    ? "border-accent font-bold text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {tab === "unsubscribed" ? (
        <UnsubscribedList />
      ) : (
        <List key={tab} status={tab} tracking={options.data?.tracking_on ?? false} />
      )}
    </RequiresPermission>
  );
}
