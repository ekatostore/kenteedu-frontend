"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { RotateCcw, Search, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { useBinAction, useRecycleBin, type BinItem, type BinOutcome } from "./extras-api";
import {
  binFiltersFrom,
  binQuery,
  binSearch,
  linkedLine,
  outcomeLine,
  removedIn,
  removedTone,
  type BinFilters,
} from "./extras";
import { SettingsFrame, TabError } from "./settings-shell";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-top text-body-sm text-ink";

interface Result {
  kind: "restore" | "purge";
  outcome: BinOutcome;
  names: Record<string, string>;
}

function ResultNotice({ result }: { result: Result }) {
  const { tone, text } = outcomeLine(
    result.kind,
    result.outcome.done.length,
    result.outcome.failed.length,
  );
  return (
    <Alert tone={tone} role={tone === "success" ? undefined : "alert"}>
      <p>{text}</p>
      {result.outcome.failed.length > 0 && (
        <ul className="mt-2 list-disc ps-5">
          {result.outcome.failed.map((failure) => (
            <li key={failure.id}>
              <span className="font-semibold">{result.names[failure.id] ?? "An item"}:</span>{" "}
              {failure.message}
            </li>
          ))}
        </ul>
      )}
    </Alert>
  );
}

function PurgeDialog({
  items,
  pending,
  onConfirm,
  onOpenChange,
}: {
  items: BinItem[];
  pending: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const one = items.length === 1;
  return (
    <Dialog open={items.length > 0} onOpenChange={onOpenChange}>
      <DialogContent
        title={one ? "Delete this for good?" : `Delete ${items.length} items for good?`}
        description="They can’t be restored afterwards. Anything other records still use stays in the bin."
      >
        <DialogBody>
          <ul className="flex max-h-60 flex-col gap-1 overflow-y-auto font-sans text-body-sm text-ink">
            {items.map((item) => (
              <li key={item.id}>
                <span className="font-semibold">{item.name}</span>{" "}
                <span className="text-muted">· {item.type_label}</span>
              </li>
            ))}
          </ul>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button variant="danger" loading={pending} loadingText="Deleting…" onClick={onConfirm}>
            Delete permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FilterBar({
  filters,
  types,
  onChange,
}: {
  filters: BinFilters;
  types: { key: string; label: string; count: number }[];
  onChange: (next: Partial<BinFilters>) => void;
}) {
  const apply = useCallback((q: string) => onChange({ q }), [onChange]);
  const [q, setQ] = useSearchBox(filters.q, apply);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="relative min-w-60 flex-1">
        <label htmlFor="bin-search" className="sr-only">
          Search deleted items
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
        />
        <Input
          id="bin-search"
          type="search"
          className="ps-11"
          placeholder="Search deleted items"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="bin-type" className="font-sans text-label text-muted">
          Type
        </label>
        <NativeSelect
          id="bin-type"
          className="w-auto min-w-44"
          value={filters.type}
          onChange={(event) => onChange({ type: event.target.value })}
        >
          <option value="">All types</option>
          {types
            .filter((type) => type.count > 0 || type.key === filters.type)
            .map((type) => (
              <option key={type.key} value={type.key}>
                {`${type.label} (${type.count})`}
              </option>
            ))}
        </NativeSelect>
      </div>
    </div>
  );
}

function Bin() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = binFiltersFrom(params);
  const search = binSearch(filters);
  const bin = useRecycleBin(binQuery(filters));
  const restore = useBinAction("restore");
  const purge = useBinAction("purge");
  const [now] = useState(() => new Date());
  const canEdit = can("settings", "edit");

  const [selected, setSelected] = useState<ReadonlyMap<string, BinItem>>(new Map());
  const [selectedFor, setSelectedFor] = useState(search);
  if (selectedFor !== search) {
    setSelectedFor(search);
    setSelected(new Map());
  }
  const [confirming, setConfirming] = useState<BinItem[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const change = useCallback(
    (next: Partial<BinFilters>) => {
      const merged = { ...binFiltersFrom(params), ...next };
      if (!("page" in next)) merged.page = 1;
      router.replace(`${pathname}${binSearch(merged)}`, { scroll: false });
    },
    [params, pathname, router],
  );

  function run(kind: "restore" | "purge", items: BinItem[]) {
    const names = Object.fromEntries(items.map((item) => [item.id, item.name]));
    setResult(null);
    setProblem(null);
    (kind === "restore" ? restore : purge).mutate(
      items.map((item) => item.id),
      {
        onSuccess: (outcome) => {
          setResult({ kind, outcome, names });
          setSelected((current) => {
            const next = new Map(current);
            outcome.done.forEach((id) => next.delete(id));
            return next;
          });
          setConfirming([]);
        },
        onError: (failure) => {
          setProblem(message(failure));
          setConfirming([]);
        },
      },
    );
  }

  function tick(item: BinItem, on: boolean) {
    setSelected((current) => {
      const next = new Map(current);
      if (on) next.set(item.id, item);
      else next.delete(item.id);
      return next;
    });
  }

  const rows = bin.data?.results ?? [];
  const chosen = [...selected.values()];
  const allTicked = rows.length > 0 && rows.every((item) => selected.has(item.id));
  const busy = restore.isPending || purge.isPending;
  const keepDays = bin.data?.keep_days ?? 30;

  return (
    <SettingsFrame tab="recycle-bin">
      <div className="flex flex-col gap-6">
        <Alert tone="info" title="Deleted items wait here">
          {`Records people delete stay in the recycle bin for ${keepDays} days, then they’re removed for good. Restoring an item brings back what was deleted with it, such as a grade level’s classes.`}
        </Alert>
        <div role="status" className={result?.outcome.failed.length === 0 ? "" : "sr-only"}>
          {result && result.outcome.failed.length === 0 && <ResultNotice result={result} />}
        </div>
        {result && result.outcome.failed.length > 0 && <ResultNotice result={result} />}
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}

        <section
          aria-label="Recycle bin"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <FilterBar filters={filters} types={bin.data?.types ?? []} onChange={change} />

          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-subtle px-4 py-3 font-sans text-body-sm">
              <span className="mr-auto font-bold text-ink">
                {chosen.length === 1 ? "1 selected" : `${chosen.length} selected`}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                loading={restore.isPending}
                loadingText="Restoring…"
                onClick={() => run("restore", chosen)}
              >
                <RotateCcw aria-hidden="true" /> Restore
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-danger"
                disabled={busy}
                onClick={() => setConfirming(chosen)}
              >
                <Trash2 aria-hidden="true" /> Delete permanently
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected(new Map())}>
                Clear
              </Button>
            </div>
          )}

          {bin.isPending ? (
            <div role="status" aria-label="Loading the recycle bin" className="flex flex-col gap-3">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : bin.isError ? (
            <TabError message={message(bin.error)} onRetry={() => void bin.refetch()} />
          ) : rows.length === 0 ? (
            <p className="py-10 text-center font-sans text-body-sm text-muted">
              {search ? "Nothing deleted matches these filters." : "The recycle bin is empty."}
            </p>
          ) : (
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[52rem] border-collapse text-left font-sans">
                <caption className="sr-only">Deleted items, most recent first</caption>
                <thead>
                  <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
                    {canEdit && (
                      <th scope="col" className={`${th} w-12`}>
                        <input
                          type="checkbox"
                          aria-label="Select everything on this page"
                          checked={allTicked}
                          onChange={(event) =>
                            rows.forEach((item) => tick(item, event.target.checked))
                          }
                          className="size-5 cursor-pointer accent-success"
                        />
                      </th>
                    )}
                    <th scope="col" className={th}>
                      Item
                    </th>
                    <th scope="col" className={th}>
                      Type
                    </th>
                    <th scope="col" className={th}>
                      Deleted by
                    </th>
                    <th scope="col" className={th}>
                      Deleted
                    </th>
                    <th scope="col" className={th}>
                      Auto-removed in
                    </th>
                    {canEdit && (
                      <th scope="col" className={th}>
                        <span className="sr-only">Restore</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => {
                    const extra = [item.detail, linkedLine(item.linked)].filter(Boolean);
                    return (
                      <tr key={item.id} className="border-b border-line last:border-0">
                        {canEdit && (
                          <td className={td}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${item.name}`}
                              checked={selected.has(item.id)}
                              onChange={(event) => tick(item, event.target.checked)}
                              className="size-5 cursor-pointer accent-success"
                            />
                          </td>
                        )}
                        <td className={td}>
                          <p className="font-semibold">{item.name}</p>
                          {extra.length > 0 && (
                            <p className="text-caption text-muted">{extra.join(" · ")}</p>
                          )}
                          {item.note && (
                            <p className="text-caption text-warning-ink">{item.note}</p>
                          )}
                        </td>
                        <td className={td}>
                          <Badge tone="neutral">{item.type_label}</Badge>
                        </td>
                        <td className={`${td} text-ink-soft`}>{item.deleted_by || "—"}</td>
                        <td className={`${td} whitespace-nowrap text-ink-soft tabular-nums`}>
                          <time dateTime={item.deleted_at}>{stamp(item.deleted_at, now)}</time>
                        </td>
                        <td className={td}>
                          <Badge tone={removedTone(item.days_left)}>
                            {removedIn(item.days_left)}
                          </Badge>
                        </td>
                        {canEdit && (
                          <td className={`${td} text-right`}>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              aria-label={`Restore ${item.name}`}
                              onClick={() => run("restore", [item])}
                            >
                              <RotateCcw aria-hidden="true" /> Restore
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {bin.data && bin.data.count > 0 && (
            <Pagination
              page={bin.data.page}
              pageSize={bin.data.page_size}
              count={bin.data.count}
              totalPages={bin.data.total_pages}
              noun="items"
              onPageChange={(next) => change({ page: next })}
            />
          )}
        </section>
      </div>

      <PurgeDialog
        items={confirming}
        pending={purge.isPending}
        onConfirm={() => run("purge", confirming)}
        onOpenChange={(open) => {
          if (!open) setConfirming([]);
        }}
      />
    </SettingsFrame>
  );
}

/** Settings → Recycle bin (09/06): restore what was deleted, or delete it for good. */
export function RecycleBinPage() {
  const { can } = useSession();
  if (!can("settings")) {
    return (
      <SettingsFrame tab="recycle-bin">
        <span />
      </SettingsFrame>
    );
  }
  return <Bin />;
}
