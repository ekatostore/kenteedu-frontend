"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";

import { useChargeNow, useDeleteItem, useInventory, useItem, useMovements } from "./api";
import { ItemDialog, MoveDialog, RequestDialog, failureText } from "./dialogs";
import { MOVES, cedis, type MoveKind } from "./inventory";
import { MovementTable, card } from "./inventory-page";

function Uncharged({ itemId }: { itemId: string }) {
  const movements = useMovements({ item: itemId, kind: "issued" });
  const charge = useChargeNow();
  const waiting = (movements.data?.results ?? []).filter(
    (movement) => movement.charge && !movement.charged_on_invoice,
  );
  if (waiting.length === 0) return null;
  return (
    <section aria-label="Charges not on an invoice yet" className={card}>
      <h2 className="font-sans text-title text-ink">Charges not on an invoice yet</h2>
      <p className="mt-1 font-sans text-body-sm text-ink-soft">
        These students had no fees invoice when the item was issued.
      </p>
      {charge.isError && (
        <Alert tone="danger" role="alert" className="mt-3">
          {failureText(charge.error)}
        </Alert>
      )}
      <ul className="mt-3 flex flex-col divide-y divide-line">
        {waiting.map((movement) => (
          <li key={movement.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span className="font-sans text-body-sm text-ink">
              <span className="font-bold">{movement.student?.name}</span>
              {` · ${cedis(movement.charge)}`}
            </span>
            <Button
              size="sm"
              variant="outline"
              loading={charge.isPending && charge.variables === movement.id}
              onClick={() => charge.mutate(movement.id)}
            >
              Charge now
              <span className="sr-only">{` ${movement.student?.name ?? ""}`}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ItemView({ id }: { id: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const item = useItem(id);
  const overview = useInventory();
  const remove = useDeleteItem();
  const [dialog, setDialog] = useState<"" | "edit" | "ask" | MoveKind>("");
  const office = overview.data?.manages ?? false;
  if (item.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (item.isError) {
    return (
      <Alert tone="danger" role="alert">
        {item.error.message}
      </Alert>
    );
  }
  const data = item.data;
  const movements = data.movements ?? [];
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/inventory" className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft aria-hidden="true" className="size-4" /> Inventory
          </Link>
        }
        title={data.name}
        description={
          [data.category, data.code, data.location].filter(Boolean).join(" · ") || undefined
        }
        actions={
          office ? (
            <Button variant="outline" onClick={() => setDialog("edit")}>
              Change item
            </Button>
          ) : overview.data?.can_request && data.active ? (
            <Button onClick={() => setDialog("ask")}>Ask the store</Button>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-6">
        {!data.active && <Alert tone="warning">This item isn’t stocked any more.</Alert>}
        <section aria-label="Stock" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="font-sans">
              <p className="text-caption font-bold text-muted uppercase">In stock</p>
              <p className="font-display text-display-md text-ink tabular-nums">
                {`${data.quantity} ${data.unit}`}
              </p>
              <p className="text-body-sm text-ink-soft">
                {[
                  data.reorder_level ? `Low at ${data.reorder_level}` : "",
                  data.price ? `${cedis(data.price)} to students` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {data.low && <Badge tone="warning">Low stock</Badge>}
          </div>
          {office && data.active && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              {MOVES.map((move) => (
                <Button
                  key={move.value}
                  size="sm"
                  variant={move.value === "issued" ? "primary" : "outline"}
                  disabled={
                    (move.value === "issued" || move.value === "written_off") && data.quantity <= 0
                  }
                  onClick={() => setDialog(move.value)}
                >
                  {move.label}
                </Button>
              ))}
            </div>
          )}
          {data.notes && <p className="mt-4 font-sans text-body-sm text-ink-soft">{data.notes}</p>}
        </section>
        {office && <Uncharged itemId={data.id} />}
        {office && (
          <section aria-labelledby="movements-heading" className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="movements-heading" className="font-sans text-title text-ink">
                Latest movements
              </h2>
              <Link
                href={`/inventory?tab=history&q=${encodeURIComponent(data.name)}`}
                className="font-sans text-body-sm font-bold text-ink underline-offset-2 hover:underline"
              >
                All history
              </Link>
            </div>
            <div className="mt-4">
              {movements.length === 0 ? (
                <p className="py-6 text-center font-sans text-body-sm text-muted">
                  Nothing recorded yet.
                </p>
              ) : (
                <MovementTable movements={movements} showItem={false} />
              )}
            </div>
          </section>
        )}
        {office && (
          <section aria-label="Delete the item" className="flex flex-col items-start gap-3">
            {remove.isError && (
              <Alert tone="danger" role="alert">
                {failureText(remove.error)}
              </Alert>
            )}
            <Button
              variant="ghost"
              loading={remove.isPending}
              onClick={async () => {
                if (await confirm({ title: `Delete ${data.name}?`, confirmLabel: "Delete item" }))
                  remove.mutate(data.id, { onSuccess: () => router.push("/inventory") });
              }}
            >
              <Trash2 aria-hidden="true" /> Delete item
            </Button>
          </section>
        )}
      </div>
      {dialog === "edit" && overview.data && (
        <ItemDialog overview={overview.data} item={data} onClose={() => setDialog("")} />
      )}
      {dialog === "ask" && <RequestDialog onClose={() => setDialog("")} />}
      {dialog !== "" && dialog !== "edit" && dialog !== "ask" && overview.data && (
        <MoveDialog
          item={data}
          kind={dialog}
          overview={overview.data}
          onClose={() => setDialog("")}
        />
      )}
    </>
  );
}

/** A stock item (/inventory/items/[id]): stock on hand, movements and the store's actions. */
export function ItemPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="inventory">
      <ItemView id={id} />
    </RequiresAccess>
  );
}
