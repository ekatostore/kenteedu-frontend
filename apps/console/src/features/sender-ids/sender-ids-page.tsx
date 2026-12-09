"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/forms";
import { dayMonth } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import {
  senderFilterFrom,
  useApproveSenderId,
  useRejectSenderId,
  useResumeSenderId,
  useSenderIds,
  type SenderFilter,
  type SenderIdList,
  type SenderIdRow,
} from "./api";
import { senderTone } from "./statuses";

const ARKESEL = "https://sms.arkesel.com";
const MIN_NOTE = 3;

const problem = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const day = (iso: string | null) => (iso ? dayMonth(new Date(iso)) : "—");

function emptyText(filter: SenderFilter, searching: boolean): string {
  if (searching) return "No sender IDs match that search.";
  if (filter === "pending") return "No school is waiting for a sender ID.";
  if (filter === "paused") return "Every school’s sender ID is working.";
  return "Nothing here yet.";
}

function ApproveDialog({ row, onClose }: { row: SenderIdRow; onClose: () => void }) {
  const approve = useApproveSenderId();
  const [registered, setRegistered] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        size="sm"
        title={`Approve ${row.name}?`}
        description={`${row.school.name}’s texts go out as ${row.name} straight away. Approve it only once Arkesel shows it as approved.`}
      >
        <DialogBody>
          {approve.isError && (
            <Alert tone="danger" role="alert">
              {problem(approve.error)}
            </Alert>
          )}
          <ol className="flex list-decimal flex-col gap-1 pl-5 font-sans text-body-sm text-ink">
            <li>
              In Arkesel, open Sender IDs and request <strong>{row.name}</strong>
              {row.purpose ? ` (purpose: ${row.purpose})` : ""}.
            </li>
            <li>Wait for the networks to approve it (usually a few working days).</li>
            <li>Approve it here. The school is told by email and in the app.</li>
          </ol>
          <Button variant="outline" asChild className="self-start">
            <a href={ARKESEL} target="_blank" rel="noreferrer">
              Open Arkesel <ExternalLink aria-hidden="true" />
            </a>
          </Button>
          <Checkbox
            label={`${row.name} is approved on Arkesel`}
            checked={registered}
            onChange={(event) => setRegistered(event.target.checked)}
          />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            disabled={!registered}
            loading={approve.isPending}
            loadingText="Approving…"
            onClick={() => approve.mutate(row.id, { onSuccess: onClose })}
          >
            Approve {row.name}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({ row, onClose }: { row: SenderIdRow; onClose: () => void }) {
  const reject = useRejectSenderId();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (note.trim().length < MIN_NOTE) {
      setError("Say why, so the school can ask for a better name.");
      return;
    }
    setError(null);
    reject.mutate({ id: row.id, note: note.trim() }, { onSuccess: onClose });
  }

  const field = reject.error instanceof ApiError ? reject.error.fieldErrors.note?.[0] : undefined;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        size="sm"
        title={`Don’t approve ${row.name}?`}
        description={`${row.school.name} sees your reason and can ask for another name.`}
      >
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            {reject.isError && !field && (
              <Alert tone="danger" role="alert">
                {problem(reject.error)}
              </Alert>
            )}
            <Field
              label="Reason"
              required
              error={error ?? field}
              hint="The school sees this, so write it for them."
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={3}
                  maxLength={300}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. MTN asks that it names the school. Try NBRIDGE SCH."
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button type="submit" variant="danger" loading={reject.isPending} loadingText="Saving…">
              Don’t approve
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Row({
  row,
  canManage,
  onApprove,
  onReject,
}: {
  row: SenderIdRow;
  canManage: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const resume = useResumeSenderId();
  const status = row.paused ? "Paused" : row.status_label;
  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 font-sans last:border-0 md:flex-row md:items-start md:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-body font-bold tracking-wide text-ink">{row.name}</span>
          <Badge tone={senderTone(row)}>{status}</Badge>
        </div>
        <Link
          href={`/schools/${row.school.id}`}
          className="w-fit text-body-sm font-semibold text-ink underline-offset-2 hover:underline"
        >
          {row.school.name}
        </Link>
        <p className="text-caption text-muted">
          {`Asked ${day(row.asked_at)}`}
          {row.asked_by ? ` by ${row.asked_by}` : ""}
          {row.asked_by_email ? ` (${row.asked_by_email})` : ""}
          {row.decided_at && row.status !== "pending"
            ? ` · ${row.status === "approved" ? "approved" : "decided"} ${day(row.decided_at)}${row.decided_by ? ` by ${row.decided_by}` : ""}`
            : ""}
        </p>
        {row.purpose && <p className="text-body-sm text-ink">{`For: ${row.purpose}`}</p>}
        {row.note && <p className="text-body-sm text-muted">{`Reason: ${row.note}`}</p>}
        {row.paused && (
          <Alert tone="warning" className="mt-1">
            {`Arkesel refused it on ${day(row.paused_at)}: ${row.pause_reason || "no reason given"}. The school’s texts go out under the platform’s name until you resume it.`}
          </Alert>
        )}
        {resume.isError && (
          <Alert tone="danger" role="alert" className="mt-1">
            {problem(resume.error)}
          </Alert>
        )}
      </div>
      {canManage && (row.status === "pending" || row.paused) && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {row.status === "pending" && (
            <>
              <Button onClick={onApprove}>Approve</Button>
              <Button variant="outline" onClick={onReject}>
                Don’t approve
              </Button>
            </>
          )}
          {row.paused && (
            <Button
              variant="outline"
              loading={resume.isPending}
              loadingText="Resuming…"
              onClick={() => resume.mutate(row.id)}
            >
              Resume
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function chipsFor(data: SenderIdList | undefined) {
  const counts = data?.counts;
  return [
    { value: "pending" as const, label: "Waiting", count: counts?.pending || undefined },
    { value: "paused" as const, label: "Paused", count: counts?.paused || undefined },
    { value: "approved" as const, label: "In use", count: counts?.approved },
    { value: "rejected" as const, label: "Not approved" },
    { value: "all" as const, label: "All" },
  ];
}

function SenderIds() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can } = useSession();
  const filter = senderFilterFrom(params.get("status"));
  const query = params.get("q") ?? "";
  const list = useSenderIds(filter, query);
  const [approving, setApproving] = useState<SenderIdRow | null>(null);
  const [rejecting, setRejecting] = useState<SenderIdRow | null>(null);

  const go = useCallback(
    (change: { status?: SenderFilter; q?: string }) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(change)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      const search = next.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );
  const [q, setQ] = useSearchBox(query, (value) => go({ q: value.trim() }));
  const rows = list.data?.results ?? [];
  const platform = list.data?.platform_sender;

  return (
    <>
      <PageHeader
        eyebrow="Communication / SMS sender IDs"
        title="SMS sender IDs"
        description={`The names schools’ texts go out under. Register each request on Arkesel, then approve it here. Until then, and if Arkesel refuses one, texts go out as ${platform || "the platform’s"}.`}
      />
      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <FilterChips
            label="Show"
            chips={chipsFor(list.data)}
            value={filter}
            onChange={(status) => go({ status })}
          />
          <div className="relative w-full lg:w-72">
            <label htmlFor="sender-search" className="sr-only">
              Search name or school
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="sender-search"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search name or school"
              className="pl-10"
            />
          </div>
        </div>

        {list.isPending && (
          <div role="status" aria-label="Loading sender IDs" className="flex flex-col gap-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-20 rounded-lg" />
            ))}
          </div>
        )}
        {list.isError && (
          <div className="flex flex-col items-start gap-4">
            <Alert tone="danger" role="alert" title="We couldn’t load the sender IDs">
              {list.error.message}
            </Alert>
            <Button variant="outline" onClick={() => void list.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {list.data &&
          (rows.length > 0 ? (
            <ul aria-busy={list.isPlaceholderData || undefined} className="flex flex-col">
              {rows.map((row) => (
                <Row
                  key={row.id}
                  row={row}
                  canManage={can("schools.manage")}
                  onApprove={() => setApproving(row)}
                  onReject={() => setRejecting(row)}
                />
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              {emptyText(filter, query !== "")}
            </p>
          ))}
      </Card>
      {approving && <ApproveDialog row={approving} onClose={() => setApproving(null)} />}
      {rejecting && <RejectDialog row={rejecting} onClose={() => setRejecting(null)} />}
    </>
  );
}

export function SenderIdsPage() {
  return (
    <RequiresPermission permission="schools.view" title="SMS sender IDs">
      <SenderIds />
    </RequiresPermission>
  );
}
