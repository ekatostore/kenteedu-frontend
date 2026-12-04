"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { ArrowDown, ArrowLeft, ArrowUp, ClipboardCheck, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";

import { useDeleteRoute, useRoute, useSaveRoute, useTransport, type RouteDetail } from "./api";
import { RiderDialog } from "./riders";
import { fareText, stopsBody, type StopRow } from "./transport";
import { RiderTable, RouteDialog, card, failureText } from "./transport-page";

function Stops({ route, office }: { route: RouteDetail; office: boolean }) {
  const save = useSaveRoute();
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<(StopRow & { key: string })[]>([]);
  const stops = route.stops ?? [];

  const start = () => {
    setRows(
      stops.map((stop) => ({
        key: stop.id,
        id: stop.id,
        name: stop.name,
        pickup_at: stop.pickup_at ?? "",
        dropoff_at: stop.dropoff_at ?? "",
      })),
    );
    save.reset();
    setEditing(true);
  };
  const set = (index: number, key: keyof StopRow, value: string) =>
    setRows((current) => current.map((row, at) => (at === index ? { ...row, [key]: value } : row)));
  const move = (index: number, by: number) =>
    setRows((current) => {
      const next = [...current];
      const [row] = next.splice(index, 1);
      if (row) next.splice(index + by, 0, row);
      return next;
    });

  return (
    <section aria-labelledby="stops-heading" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="stops-heading" className="font-sans text-title text-ink">
          Stops
        </h2>
        {office && !editing && (
          <Button size="sm" variant="outline" onClick={start}>
            {stops.length ? "Change stops" : "Add stops"}
          </Button>
        )}
      </div>
      {!editing ? (
        stops.length === 0 ? (
          <p className="mt-4 font-sans text-body-sm text-muted">No stops set.</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-2">
            {stops.map((stop, index) => (
              <li
                key={stop.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border border-line px-4 py-3 font-sans text-body-sm"
              >
                <span className="font-bold text-muted tabular-nums">{index + 1}</span>
                <span className="font-bold text-ink">{stop.name}</span>
                <span className="text-ink-soft">
                  {[
                    stop.pickup_at ? `Pick-up ${stop.pickup_at}` : "",
                    stop.dropoff_at ? `Drop-off ${stop.dropoff_at}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ol>
        )
      ) : (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(
              { id: route.id, body: { stops: stopsBody(rows) } },
              { onSuccess: () => setEditing(false) },
            );
          }}
        >
          {save.isError && (
            <Alert tone="danger" role="alert">
              {failureText(save.error)}
            </Alert>
          )}
          <p className="font-sans text-body-sm text-ink-soft">
            In the order the bus reaches them in the morning. Riders at a stop you remove stay on
            the route with no stop.
          </p>
          <ol className="flex flex-col gap-3">
            {rows.map((row, index) => (
              <li
                key={row.key}
                className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end"
              >
                <label className="flex flex-col gap-1 font-sans text-label text-ink">
                  {`Stop ${index + 1}`}
                  <Input
                    value={row.name}
                    maxLength={80}
                    placeholder="Kasoa Old Market"
                    onChange={(event) => set(index, "name", event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 font-sans text-label text-ink">
                  Pick-up
                  <Input
                    type="time"
                    value={row.pickup_at}
                    onChange={(event) => set(index, "pickup_at", event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 font-sans text-label text-ink">
                  Drop-off
                  <Input
                    type="time"
                    value={row.dropoff_at}
                    onChange={(event) => set(index, "dropoff_at", event.target.value)}
                  />
                </label>
                <span className="flex gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp aria-hidden="true" />
                    <span className="sr-only">{`Move stop ${index + 1} up`}</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                    <span className="sr-only">{`Move stop ${index + 1} down`}</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setRows((current) => current.filter((_, at) => at !== index))}
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="sr-only">{`Remove stop ${index + 1}`}</span>
                  </Button>
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setRows((current) => [
                  ...current,
                  {
                    key: `new-${Date.now()}-${Math.random()}`,
                    id: "",
                    name: "",
                    pickup_at: "",
                    dropoff_at: "",
                  },
                ])
              }
            >
              <Plus aria-hidden="true" /> Add a stop
            </Button>
            <span className="flex gap-3">
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending} loadingText="Saving…">
                Save stops
              </Button>
            </span>
          </div>
        </form>
      )}
    </section>
  );
}

function RouteView({ id }: { id: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const route = useRoute(id);
  const overview = useTransport();
  const remove = useDeleteRoute();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const office = overview.data?.manages ?? false;

  if (route.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (route.isError) {
    return (
      <Alert tone="danger" role="alert">
        {route.error.message}
      </Alert>
    );
  }
  const data = route.data;
  const seats = data.vehicle?.capacity;
  const crewLine = (person: RouteDetail["driver"]) =>
    person ? [person.full_name, person.phone].filter(Boolean).join(" · ") : "Not set";
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/transport" className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft aria-hidden="true" className="size-4" /> Transport
          </Link>
        }
        title={data.name}
        description={data.notes || undefined}
        actions={
          <span className="flex flex-wrap gap-3">
            {(office || data.crew) && data.active && (
              <Button asChild>
                <Link href={`/transport/routes/${data.id}/register`}>
                  <ClipboardCheck aria-hidden="true" /> Boarding register
                </Link>
              </Button>
            )}
            {office && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                Change route
              </Button>
            )}
          </span>
        }
      />
      <div className="flex flex-col gap-6">
        {!data.active && <Alert tone="warning">This route isn’t running.</Alert>}
        <section aria-label="About the route" className={card}>
          <dl className="grid gap-4 font-sans text-body-sm sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <dt className="text-muted">Bus</dt>
              <dd className="text-ink">
                {data.vehicle
                  ? [data.vehicle.name, data.vehicle.registration].filter(Boolean).join(" · ")
                  : "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Driver</dt>
              <dd className="text-ink">{crewLine(data.driver)}</dd>
            </div>
            <div>
              <dt className="text-muted">Attendant</dt>
              <dd className="text-ink">{crewLine(data.attendant)}</dd>
            </div>
            {office && (
              <div>
                <dt className="text-muted">Fare a term</dt>
                <dd className="text-ink">
                  {fareText(data.fare) || "The fee structure’s bus fee"}
                  {data.one_way_fare && (
                    <span className="block text-ink-soft">{`One way ${fareText(data.one_way_fare)}`}</span>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </section>
        <Stops route={data} office={office} />
        <section aria-labelledby="riders-heading" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="riders-heading" className="font-sans text-title text-ink">
              Riders
            </h2>
            <span className="flex flex-wrap items-center gap-3">
              <Badge
                tone={seats !== undefined && data.rider_list.length > seats ? "danger" : "neutral"}
              >
                {seats !== undefined
                  ? `${data.rider_list.length} of ${seats} seats`
                  : `${data.rider_list.length} riders`}
              </Badge>
              {office && data.active && (
                <Button size="sm" onClick={() => setAdding(true)}>
                  <Plus aria-hidden="true" /> Add rider
                </Button>
              )}
            </span>
          </div>
          <div className="mt-4">
            {data.rider_list.length === 0 ? (
              <p className="py-6 text-center font-sans text-body-sm text-muted">
                Nobody rides this route yet.
              </p>
            ) : (
              <RiderTable
                riders={data.rider_list}
                routes={overview.data?.routes ?? []}
                office={office}
                showRoute={false}
              />
            )}
          </div>
        </section>
        {office && (
          <section aria-label="Delete the route" className="flex flex-col items-start gap-3">
            {remove.isError && (
              <Alert tone="danger" role="alert">
                {failureText(remove.error)}
              </Alert>
            )}
            <Button
              variant="ghost"
              loading={remove.isPending}
              onClick={async () => {
                if (await confirm({ title: `Delete ${data.name}?`, confirmLabel: "Delete route" }))
                  remove.mutate(data.id, { onSuccess: () => router.push("/transport") });
              }}
            >
              <Trash2 aria-hidden="true" /> Delete route
            </Button>
          </section>
        )}
      </div>
      {editing && overview.data && (
        <RouteDialog open onOpenChange={setEditing} overview={overview.data} route={data} />
      )}
      {adding && (
        <RiderDialog
          open
          onOpenChange={setAdding}
          routes={overview.data?.routes ?? []}
          routeId={data.id}
        />
      )}
    </>
  );
}

/** A route (/transport/routes/[id]): its crew, stops and riders. */
export function RoutePage({ id }: { id: string }) {
  return (
    <RequiresAccess module="transport">
      <RouteView id={id} />
    </RequiresAccess>
  );
}
