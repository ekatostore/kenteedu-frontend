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
import { dayMonth } from "@/lib/format";

import { useAsset, useDeleteAsset, useInventory } from "./api";
import { AssetDialog, failureText } from "./dialogs";
import { cedis } from "./inventory";
import { card, day } from "./inventory-page";

function AssetView({ id }: { id: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const asset = useAsset(id);
  const overview = useInventory();
  const remove = useDeleteAsset();
  const [editing, setEditing] = useState(false);
  const office = overview.data?.manages ?? false;
  if (asset.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (asset.isError) {
    return (
      <Alert tone="danger" role="alert">
        {asset.error.message}
      </Alert>
    );
  }
  const data = asset.data;
  const rows: [string, string][] = [
    ["Tag", data.tag],
    ["Category", data.category],
    ["Serial number", data.serial_number],
    ["Where it is", data.location],
    ["In the care of", data.custodian?.full_name ?? ""],
    ["Bought on", data.purchased_on ? day(data.purchased_on) : ""],
    ["Cost", cedis(data.cost)],
    ["Supplier", data.supplier],
    ["Warranty until", data.warranty_until ? day(data.warranty_until) : ""],
  ];
  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href="/inventory?tab=assets"
            className="inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Assets
          </Link>
        }
        title={data.name}
        description={data.tag}
        actions={
          office ? (
            <Button variant="outline" onClick={() => setEditing(true)}>
              Change asset
            </Button>
          ) : undefined
        }
      />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section aria-label="About the asset" className={card}>
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge
              tone={
                data.condition === "broken"
                  ? "danger"
                  : data.condition === "poor"
                    ? "warning"
                    : "success"
              }
            >
              {data.condition_label}
            </Badge>
            <Badge tone={data.status === "missing" ? "danger" : "neutral"}>
              {data.status_label}
            </Badge>
          </div>
          <dl className="grid gap-4 font-sans text-body-sm sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="text-ink">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          {data.notes && <p className="mt-4 font-sans text-body-sm text-ink-soft">{data.notes}</p>}
        </section>
        <section aria-labelledby="history-heading" className={card}>
          <h2 id="history-heading" className="font-sans text-title text-ink">
            History
          </h2>
          <ol className="mt-4 flex flex-col gap-3">
            {(data.history ?? []).map((entry, index) => (
              <li key={`${entry.at}-${index}`} className="font-sans text-body-sm">
                <p className="text-ink">{entry.text}</p>
                <p className="text-ink-soft">
                  {[dayMonth(entry.at.slice(0, 10)), entry.by].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      {office && (
        <section aria-label="Delete the asset" className="mt-6 flex flex-col items-start gap-3">
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {failureText(remove.error)}
            </Alert>
          )}
          <p className="font-sans text-body-sm text-ink-soft">
            Gone for good? Change its status to “Disposed of” instead, so the record stays.
          </p>
          <Button
            variant="ghost"
            loading={remove.isPending}
            onClick={async () => {
              if (
                await confirm({
                  title: `Delete ${data.tag}?`,
                  description: "Only for a record added by mistake.",
                  confirmLabel: "Delete record",
                })
              )
                remove.mutate(data.id, { onSuccess: () => router.push("/inventory?tab=assets") });
            }}
          >
            <Trash2 aria-hidden="true" /> Delete record
          </Button>
        </section>
      )}
      {editing && overview.data && (
        <AssetDialog overview={overview.data} asset={data} onClose={() => setEditing(false)} />
      )}
    </>
  );
}

/** An asset (/inventory/assets/[id]): its details and history. */
export function AssetPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="inventory">
      <AssetView id={id} />
    </RequiresAccess>
  );
}
