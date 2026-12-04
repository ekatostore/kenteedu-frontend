"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { PackagePlus, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";
import { dayMonth } from "@/lib/format";

import {
  useAssets,
  useItems,
  useMovements,
  useRequestAction,
  useRequests,
  useInventory,
  type Asset,
  type InventoryOverview,
  type Movement,
  type StockRequest,
} from "./api";
import { AssetDialog, IssueRequestDialog, ItemDialog, RequestDialog, failureText } from "./dialogs";
import { cedis, partyOf, signed } from "./inventory";

type Tab = "stock" | "requests" | "assets" | "history" | "mine";

export const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
export const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";
export const card = "rounded-2xl border border-line bg-surface-raised p-5";

export const day = (value: string) => `${dayMonth(value)} ${value.slice(0, 4)}`;

function useQueryState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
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
  return { params, change };
}

function SearchBox({
  id,
  label,
  value,
  onSearch,
}: {
  id: string;
  label: string;
  value: string;
  onSearch: (value: string) => void;
}) {
  const [typed, setTyped] = useState(value);
  return (
    <form
      role="search"
      className="relative min-w-60 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(typed.trim());
      }}
    >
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
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => onSearch(typed.trim())}
      />
    </form>
  );
}

function Paged({
  data,
  noun,
  onPage,
}: {
  data: { page: number; page_size: number; count: number; total_pages: number };
  noun: string;
  onPage: (page: number) => void;
}) {
  if (data.total_pages <= 1) return null;
  return (
    <Pagination
      className="mt-4"
      page={data.page}
      pageSize={data.page_size}
      count={data.count}
      totalPages={data.total_pages}
      noun={noun}
      onPageChange={onPage}
    />
  );
}

// --- stock ----------------------------------------------------------------------------------

function Stock({ overview }: { overview: InventoryOverview }) {
  const { params, change } = useQueryState();
  const query = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    low: params.get("low") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const items = useItems(query);
  const office = overview.manages;
  return (
    <section aria-label="Stock" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          id="items-q"
          label="Item, code or where it’s kept"
          value={query.q ?? ""}
          onSearch={(q) => change({ q, page: "" })}
        />
        <NativeSelect
          aria-label="Category"
          className="w-auto min-w-40"
          value={query.category ?? ""}
          onChange={(event) => change({ category: event.target.value, page: "" })}
        >
          <option value="">Every category</option>
          {overview.categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </NativeSelect>
        {office && (
          <Checkbox
            label="Only low stock"
            checked={query.low === "1"}
            onChange={(event) => change({ low: event.target.checked ? "1" : "", page: "" })}
          />
        )}
      </div>
      <div className="mt-5">
        {items.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : items.isError ? (
          <Alert tone="danger" role="alert">
            {items.error.message}
          </Alert>
        ) : items.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {query.q || query.category || query.low ? "No items match." : "No stock items yet."}
          </p>
        ) : (
          <>
            <div className="relative -mx-3 overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <caption className="sr-only">Stock items</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Item</th>
                    <th className={th}>Category</th>
                    <th className={th}>Kept at</th>
                    <th className={cn(th, "text-right")}>In stock</th>
                    {office && <th className={cn(th, "text-right")}>Price</th>}
                  </tr>
                </thead>
                <tbody>
                  {items.data.results.map((item) => (
                    <tr key={item.id} className="border-b border-line last:border-0">
                      <td className={td}>
                        <Link
                          href={`/inventory/items/${item.id}`}
                          className="font-bold underline-offset-2 hover:underline"
                        >
                          {item.name}
                        </Link>
                        {item.code && <span className="block text-ink-soft">{item.code}</span>}
                      </td>
                      <td className={td}>{item.category || "—"}</td>
                      <td className={td}>{item.location || "—"}</td>
                      <td className={cn(td, "text-right tabular-nums")}>
                        <Badge
                          tone={item.quantity <= 0 ? "danger" : item.low ? "warning" : "success"}
                        >
                          {`${item.quantity} ${item.unit}`}
                        </Badge>
                      </td>
                      {office && (
                        <td className={cn(td, "text-right")}>{cedis(item.price) || "—"}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paged
              data={items.data}
              noun="items"
              onPage={(next) => change({ page: String(next) })}
            />
          </>
        )}
      </div>
    </section>
  );
}

// --- requests -------------------------------------------------------------------------------

const REQUEST_TONES = {
  waiting: "warning",
  issued: "success",
  declined: "danger",
  cancelled: "neutral",
} as const;

function DeclineDialog({ onClose, found }: { onClose: () => void; found: StockRequest }) {
  const act = useRequestAction();
  const [note, setNote] = useState("");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Decline the request" description={`${found.requested_by} is told.`}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            act.mutate(
              { id: found.id, action: "decline", body: { note: note.trim() } },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {act.isError && (
              <Alert tone="danger" role="alert">
                {failureText(act.error)}
              </Alert>
            )}
            <Field id="decline-note" label="Why" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={200}
                  placeholder="Out of stock until next term."
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={act.isPending} loadingText="Declining…">
              Decline
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RequestCard({ found, office }: { found: StockRequest; office: boolean }) {
  const act = useRequestAction();
  const [dialog, setDialog] = useState<"" | "issue" | "decline">("");
  const waiting = found.status === "waiting";
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 font-sans">
          <p className="text-body font-bold text-ink">
            {office ? found.requested_by : found.purpose || "Store request"}
          </p>
          <p className="text-body-sm text-ink-soft">
            {[
              office ? found.purpose : "",
              `Asked ${dayMonth(found.created_at.slice(0, 10))}`,
              found.needed_by ? `needed by ${dayMonth(found.needed_by)}` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <Badge tone={REQUEST_TONES[found.status]}>{found.status_label}</Badge>
      </div>
      <ul className="flex flex-col gap-1 font-sans text-body-sm text-ink">
        {found.lines.map((line) => (
          <li key={line.id} className="flex flex-wrap justify-between gap-2">
            <span>{`${line.item.name} × ${line.quantity}`}</span>
            <span className="text-ink-soft">
              {found.status === "issued"
                ? `${line.issued} issued`
                : office && waiting
                  ? `${line.in_stock} ${line.unit} in stock`
                  : ""}
            </span>
          </li>
        ))}
      </ul>
      {found.decision_note && (
        <p className="font-sans text-body-sm text-ink-soft">{`“${found.decision_note}” — ${found.decided_by}`}</p>
      )}
      {act.isError && (
        <Alert tone="danger" role="alert">
          {failureText(act.error)}
        </Alert>
      )}
      {waiting && (
        <div className="flex flex-wrap justify-end gap-2">
          {office ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setDialog("decline")}>
                Decline
              </Button>
              <Button size="sm" onClick={() => setDialog("issue")}>
                Issue
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              loading={act.isPending}
              onClick={() => act.mutate({ id: found.id, action: "cancel" })}
            >
              Cancel request
            </Button>
          )}
        </div>
      )}
      {dialog === "issue" && <IssueRequestDialog found={found} onClose={() => setDialog("")} />}
      {dialog === "decline" && <DeclineDialog found={found} onClose={() => setDialog("")} />}
    </li>
  );
}

const STATUS_CHIPS = [
  { value: "waiting", label: "Waiting" },
  { value: "issued", label: "Issued" },
  { value: "declined", label: "Declined" },
  { value: "all", label: "All" },
];

function Requests({ overview }: { overview: InventoryOverview }) {
  const { params, change } = useQueryState();
  const office = overview.manages;
  const status = params.get("status") ?? (office ? "waiting" : "all");
  const query = {
    status: status === "all" ? undefined : status,
    page: params.get("page") ?? undefined,
  };
  const requests = useRequests(query);
  const [asking, setAsking] = useState(false);
  return (
    <section aria-label="Store requests" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterChips
          label="Show"
          chips={STATUS_CHIPS}
          value={status}
          onChange={(value) =>
            change({ status: value === (office ? "waiting" : "all") ? "" : value, page: "" })
          }
        />
        {overview.can_request && (
          <Button onClick={() => setAsking(true)}>
            <PackagePlus aria-hidden="true" /> Ask the store
          </Button>
        )}
      </div>
      <div className="mt-5">
        {requests.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : requests.isError ? (
          <Alert tone="danger" role="alert">
            {requests.error.message}
          </Alert>
        ) : requests.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {status === "waiting" ? "No requests waiting." : "No requests to show."}
          </p>
        ) : (
          <>
            <ul className="grid gap-3 lg:grid-cols-2">
              {requests.data.results.map((found) => (
                <RequestCard key={found.id} found={found} office={office} />
              ))}
            </ul>
            <Paged
              data={requests.data}
              noun="requests"
              onPage={(next) => change({ page: String(next) })}
            />
          </>
        )}
      </div>
      {asking && <RequestDialog onClose={() => setAsking(false)} />}
    </section>
  );
}

// --- assets ---------------------------------------------------------------------------------

export function AssetTable({ assets }: { assets: Asset[] }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[40rem]">
        <caption className="sr-only">Assets</caption>
        <thead>
          <tr className="border-b border-line">
            <th className={th}>Asset</th>
            <th className={th}>Where</th>
            <th className={th}>With</th>
            <th className={th}>Condition</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => (
            <tr key={asset.id} className="border-b border-line last:border-0">
              <td className={td}>
                <Link
                  href={`/inventory/assets/${asset.id}`}
                  className="font-bold underline-offset-2 hover:underline"
                >
                  {asset.name}
                </Link>
                <span className="block text-ink-soft">
                  {[asset.tag, asset.category].filter(Boolean).join(" · ")}
                </span>
              </td>
              <td className={td}>{asset.location || "—"}</td>
              <td className={td}>{asset.custodian?.full_name ?? "—"}</td>
              <td className={td}>
                <span className="inline-flex flex-wrap gap-1">
                  <Badge
                    tone={
                      asset.condition === "broken"
                        ? "danger"
                        : asset.condition === "poor"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {asset.condition_label}
                  </Badge>
                  {asset.status !== "in_use" && (
                    <Badge tone={asset.status === "missing" ? "danger" : "info"}>
                      {asset.status_label}
                    </Badge>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Assets({ overview, mine = false }: { overview: InventoryOverview; mine?: boolean }) {
  const { params, change } = useQueryState();
  const query = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    status: params.get("status") ?? undefined,
    attention: params.get("attention") ?? undefined,
    page: params.get("page") ?? undefined,
    mine: mine ? "1" : undefined,
  };
  const assets = useAssets(query);
  return (
    <section aria-label={mine ? "In your care" : "Assets"} className={card}>
      {!mine && (
        <div className="flex flex-wrap items-end gap-4">
          <SearchBox
            id="assets-q"
            label="Tag, name, serial number, place or person"
            value={query.q ?? ""}
            onSearch={(q) => change({ q, page: "" })}
          />
          <NativeSelect
            aria-label="Category"
            className="w-auto min-w-40"
            value={query.category ?? ""}
            onChange={(event) => change({ category: event.target.value, page: "" })}
          >
            <option value="">Every category</option>
            {overview.categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
          <Checkbox
            label="Needs attention"
            checked={query.attention === "1"}
            onChange={(event) => change({ attention: event.target.checked ? "1" : "", page: "" })}
          />
          <Checkbox
            label="Include disposed of"
            checked={query.status === "all"}
            onChange={(event) => change({ status: event.target.checked ? "all" : "", page: "" })}
          />
        </div>
      )}
      <div className={mine ? "" : "mt-5"}>
        {assets.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : assets.isError ? (
          <Alert tone="danger" role="alert">
            {assets.error.message}
          </Alert>
        ) : assets.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {mine ? "Nothing is recorded as in your care." : "No assets to show."}
          </p>
        ) : (
          <>
            <AssetTable assets={assets.data.results} />
            <Paged
              data={assets.data}
              noun="assets"
              onPage={(next) => change({ page: String(next) })}
            />
          </>
        )}
      </div>
    </section>
  );
}

// --- history --------------------------------------------------------------------------------

export function MovementTable({
  movements,
  showItem = true,
}: {
  movements: Movement[];
  showItem?: boolean;
}) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[40rem]">
        <caption className="sr-only">Stock movements</caption>
        <thead>
          <tr className="border-b border-line">
            <th className={th}>Date</th>
            {showItem && <th className={th}>Item</th>}
            <th className={th}>What</th>
            <th className={cn(th, "text-right")}>Change</th>
            <th className={cn(th, "text-right")}>Left</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => {
            const party = partyOf(movement);
            return (
              <tr key={movement.id} className="border-b border-line last:border-0">
                <td className={td}>{day(movement.date)}</td>
                {showItem && (
                  <td className={td}>
                    <Link
                      href={`/inventory/items/${movement.item.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {movement.item.name}
                    </Link>
                  </td>
                )}
                <td className={td}>
                  <span className="font-bold">{movement.kind_label}</span>
                  {party && <span className="text-ink-soft">{` · ${party}`}</span>}
                  {(movement.note || movement.reference) && (
                    <span className="block text-ink-soft">
                      {[movement.note, movement.reference].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {movement.charge && (
                    <span className="block text-ink-soft">
                      {movement.charged_on_invoice
                        ? `Charged ${cedis(movement.charge)} on ${movement.charged_on_invoice}`
                        : `${cedis(movement.charge)} to charge (no invoice yet)`}
                    </span>
                  )}
                </td>
                <td
                  className={cn(
                    td,
                    "text-right font-bold tabular-nums",
                    movement.quantity < 0 ? "text-danger-ink" : "text-success-ink",
                  )}
                >
                  {signed(movement.quantity)}
                </td>
                <td className={cn(td, "text-right tabular-nums")}>{movement.balance}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const KIND_CHIPS = [
  { value: "", label: "All" },
  { value: "received", label: "Received" },
  { value: "issued", label: "Issued" },
  { value: "returned", label: "Taken back" },
  { value: "adjusted", label: "Counts" },
  { value: "written_off", label: "Written off" },
];

function History() {
  const { params, change } = useQueryState();
  const query = {
    kind: params.get("kind") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const movements = useMovements(query);
  return (
    <section aria-label="Stock history" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          id="movements-q"
          label="Item, person, supplier or reference"
          value={query.q ?? ""}
          onSearch={(q) => change({ q, page: "" })}
        />
      </div>
      <FilterChips
        label="Kind"
        className="mt-4"
        chips={KIND_CHIPS}
        value={query.kind ?? ""}
        onChange={(value) => change({ kind: value, page: "" })}
      />
      <div className="mt-5">
        {movements.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : movements.isError ? (
          <Alert tone="danger" role="alert">
            {movements.error.message}
          </Alert>
        ) : movements.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">Nothing recorded.</p>
        ) : (
          <>
            <MovementTable movements={movements.data.results} />
            <Paged
              data={movements.data}
              noun="movements"
              onPage={(next) => change({ page: String(next) })}
            />
          </>
        )}
      </div>
    </section>
  );
}

// --- the page -------------------------------------------------------------------------------

function Inventory() {
  const { params, change } = useQueryState();
  const overview = useInventory();
  const [adding, setAdding] = useState<"" | "item" | "asset">("");
  const office = overview.data?.manages ?? false;
  const tabs: { key: Tab; label: string }[] = office
    ? [
        { key: "stock", label: "Stock" },
        { key: "requests", label: "Requests" },
        { key: "assets", label: "Assets" },
        { key: "history", label: "History" },
      ]
    : [
        ...(overview.data?.can_request ? [{ key: "requests" as Tab, label: "Your requests" }] : []),
        { key: "stock", label: "What’s in the store" },
        { key: "mine", label: "In your care" },
      ];
  const asked = params.get("tab");
  const tab = tabs.find((item) => item.key === asked)?.key ?? tabs[0]?.key ?? "stock";
  const summary = overview.data?.summary;
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Inventory"
        description={
          office
            ? "The store’s stock, staff requests, the asset register and every movement."
            : "Ask the store for what you need, and see school property in your care."
        }
        actions={
          office ? (
            <span className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setAdding("asset")}>
                <Plus aria-hidden="true" /> Add asset
              </Button>
              <Button onClick={() => setAdding("item")}>
                <Plus aria-hidden="true" /> Add stock item
              </Button>
            </span>
          ) : undefined
        }
      />
      {overview.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : overview.isError ? (
        <Alert tone="danger" role="alert">
          {overview.error.message}
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          {summary && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Stock items" value={String(summary.items)} bar="green" />
              <StatCard
                label="Low stock"
                value={String(summary.low)}
                bar={summary.low > 0 ? "red" : "ink"}
              />
              <StatCard
                label="Requests waiting"
                value={String(summary.waiting)}
                bar={summary.waiting > 0 ? "gold" : "ink"}
              />
              <StatCard
                label="Assets"
                value={String(summary.assets)}
                detail={`${summary.attention} need attention`}
                bar={summary.attention > 0 ? "red" : "ink"}
              />
            </div>
          )}
          <nav aria-label="Inventory" className="tab-strip">
            <ul className="flex min-w-max gap-2">
              {tabs.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={item.key === tab ? "page" : undefined}
                    onClick={() =>
                      change({
                        tab: item.key === tabs[0]?.key ? "" : item.key,
                        q: "",
                        page: "",
                        category: "",
                        low: "",
                        status: "",
                        attention: "",
                        kind: "",
                        request: "",
                      })
                    }
                    className={cn(
                      "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                      item.key === tab
                        ? "border-accent font-bold text-ink"
                        : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {tab === "stock" && <Stock key="stock" overview={overview.data} />}
          {tab === "requests" && <Requests overview={overview.data} />}
          {tab === "assets" && <Assets key="assets" overview={overview.data} />}
          {tab === "mine" && <Assets overview={overview.data} mine />}
          {tab === "history" && <History key="history" />}
        </div>
      )}
      {adding === "item" && overview.data && (
        <ItemDialog overview={overview.data} onClose={() => setAdding("")} />
      )}
      {adding === "asset" && overview.data && (
        <AssetDialog overview={overview.data} onClose={() => setAdding("")} />
      )}
    </>
  );
}

/** Inventory (/inventory): the store's stock, requests, assets and history; other staff ask
 * the store and see what's in their care. */
export function InventoryPage() {
  return (
    <RequiresAccess module="inventory">
      <Inventory />
    </RequiresAccess>
  );
}
