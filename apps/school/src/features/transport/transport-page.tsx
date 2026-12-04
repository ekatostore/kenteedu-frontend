"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";
import { useConfirm } from "@repo/ui/confirm";
import { Bus, ClipboardCheck, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useDeleteVehicle,
  useEndRide,
  useMyRides,
  useRiders,
  useSaveRoute,
  useSaveVehicle,
  useTransport,
  type Rider,
  type Route,
  type TransportOverview,
  type Vehicle,
} from "./api";
import { RiderDialog } from "./riders";
import { fareText } from "./transport";

type Tab = "routes" | "riders" | "vehicles";

export const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
export const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";
export const card = "rounded-2xl border border-line bg-surface-raised p-5";

export const failureText = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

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

/** "Kofi Mensah · 024 000 0000" */
function crewLine(person: Route["driver"]) {
  if (!person) return "Not set";
  return person.phone ? `${person.full_name} · ${person.phone}` : person.full_name;
}

function fares(route: Route) {
  const both = fareText(route.fare);
  const one = fareText(route.one_way_fare);
  if (!both && !one) return "The fee structure’s bus fee";
  if (both && one) return `${both} · one way ${one}`;
  return both || `One way ${one}`;
}

// --- routes ---------------------------------------------------------------------------------

export function RouteDialog({
  open,
  onOpenChange,
  overview,
  route,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  overview: TransportOverview;
  route?: Route;
}) {
  const router = useRouter();
  const save = useSaveRoute();
  const [values, setValues] = useState(() => ({
    name: route?.name ?? "",
    vehicle: route?.vehicle?.id ?? "",
    driver: route?.driver?.id ?? "",
    attendant: route?.attendant?.id ?? "",
    fare: route?.fare ?? "",
    one_way_fare: route?.one_way_fare ?? "",
    notes: route?.notes ?? "",
    active: route?.active ?? true,
  }));
  const set = (key: keyof typeof values, value: string | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));
  const staff = (key: "driver" | "attendant", label: string) => (
    <Field id={`route-${key}`} label={label} optional>
      {(control) => (
        <NativeSelect
          {...control}
          value={values[key]}
          onChange={(event) => set(key, event.target.value)}
        >
          <option value="">Nobody yet</option>
          {overview.staff.map((person) => (
            <option key={person.id} value={person.id}>
              {person.full_name}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
  const money = (key: "fare" | "one_way_fare", label: string, hint: string) => (
    <Field id={`route-${key}`} label={label} hint={hint} optional>
      {(control) => (
        <Input
          {...control}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={values[key]}
          onChange={(event) => set(key, event.target.value)}
        />
      )}
    </Field>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={route ? "Change route" : "Add a route"} size="lg">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body = {
              name: values.name.trim(),
              vehicle: values.vehicle || null,
              driver: values.driver || null,
              attendant: values.attendant || null,
              fare: values.fare === "" ? null : values.fare,
              one_way_fare: values.one_way_fare === "" ? null : values.one_way_fare,
              notes: values.notes.trim(),
              active: values.active,
            };
            save.mutate(
              { id: route?.id, body },
              {
                onSuccess: (saved) => {
                  onOpenChange(false);
                  if (!route) router.push(`/transport/routes/${saved.id}`);
                },
              },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="route-name" label="Name" required>
                {(control) => (
                  <Input
                    {...control}
                    required
                    maxLength={80}
                    placeholder="Kasoa – Weija"
                    value={values.name}
                    onChange={(event) => set("name", event.target.value)}
                  />
                )}
              </Field>
              <Field id="route-vehicle" label="Vehicle" optional>
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.vehicle}
                    onChange={(event) => set("vehicle", event.target.value)}
                  >
                    <option value="">None yet</option>
                    {overview.vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.registration
                          ? `${vehicle.name} (${vehicle.registration})`
                          : vehicle.name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              {staff("driver", "Driver")}
              {staff("attendant", "Attendant")}
              {money("fare", "Fare a term", "Empty: the fee structure’s bus fee.")}
              {money("one_way_fare", "One-way fare a term", "Empty: the full fare.")}
            </div>
            <Field id="route-notes" label="Notes" optional>
              {(control) => (
                <Textarea
                  {...control}
                  rows={2}
                  maxLength={300}
                  value={values.notes}
                  onChange={(event) => set("notes", event.target.value)}
                />
              )}
            </Field>
            {route && (
              <Switch
                label="Running"
                checked={values.active}
                onCheckedChange={(checked) => set("active", checked)}
              />
            )}
            <p className="font-sans text-body-sm text-ink-soft">
              The driver and attendant take the boarding register in the app, so they need staff
              accounts.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {route ? "Save route" : "Add route"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RouteCards({ routes, office }: { routes: Route[]; office: boolean }) {
  if (routes.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        {office ? "No routes yet. Add the first one." : "No routes to show."}
      </p>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {routes.map((route) => {
        const seats = route.vehicle?.capacity;
        return (
          <li key={route.id} className={cn(card, "flex flex-col gap-3")}>
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/transport/routes/${route.id}`}
                className="font-sans text-title text-ink underline-offset-2 hover:underline"
              >
                {route.name}
              </Link>
              {!route.active ? (
                <Badge>Not running</Badge>
              ) : route.crew ? (
                <Badge tone="info">Your route</Badge>
              ) : null}
            </div>
            <dl className="grid gap-1 font-sans text-body-sm">
              <div className="flex gap-2">
                <dt className="text-muted">Bus</dt>
                <dd className="text-ink">
                  {route.vehicle
                    ? [route.vehicle.name, route.vehicle.registration].filter(Boolean).join(" · ")
                    : "Not set"}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">Driver</dt>
                <dd className="text-ink">{crewLine(route.driver)}</dd>
              </div>
              {office && (
                <div className="flex gap-2">
                  <dt className="text-muted">Fare</dt>
                  <dd className="text-ink">{fares(route)}</dd>
                </div>
              )}
            </dl>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
              <Badge
                tone={seats !== undefined && (route.riders ?? 0) > seats ? "danger" : "neutral"}
              >
                {seats !== undefined
                  ? `${route.riders ?? 0} of ${seats} seats`
                  : `${route.riders ?? 0} riders`}
              </Badge>
              {(office || route.crew) && route.active && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/transport/routes/${route.id}/register`}>
                    <ClipboardCheck aria-hidden="true" /> Register
                    <span className="sr-only">{` for ${route.name}`}</span>
                  </Link>
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// --- riders ---------------------------------------------------------------------------------

export function RiderTable({
  riders,
  routes,
  office,
  showRoute = true,
}: {
  riders: Rider[];
  routes: Route[];
  office: boolean;
  showRoute?: boolean;
}) {
  const confirm = useConfirm();
  const [changing, setChanging] = useState<Rider | null>(null);
  const end = useEndRide();
  return (
    <>
      {end.isError && (
        <Alert tone="danger" role="alert" className="mb-4">
          {failureText(end.error)}
        </Alert>
      )}
      <div className="relative -mx-3 overflow-x-auto">
        <table className="w-full min-w-[40rem]">
          <caption className="sr-only">Riders</caption>
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Student</th>
              {showRoute && <th className={th}>Route</th>}
              <th className={th}>Stop</th>
              <th className={th}>Rides</th>
              {office && (
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {riders.map((rider) => (
              <tr key={rider.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <Link
                    href={`/students/${rider.student.id}`}
                    className="font-bold underline-offset-2 hover:underline"
                  >
                    {rider.student.full_name}
                  </Link>
                  <span className="block text-ink-soft">
                    {[rider.student.class_name, rider.student.admission_number]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </td>
                {showRoute && (
                  <td className={td}>
                    <Link
                      href={`/transport/routes/${rider.route.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {rider.route.name}
                    </Link>
                  </td>
                )}
                <td className={td}>{rider.stop?.name ?? "—"}</td>
                <td className={td}>{rider.direction_label}</td>
                {office && (
                  <td className={cn(td, "text-right")}>
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setChanging(rider)}>
                        Change
                        <span className="sr-only">{` ${rider.student.full_name}`}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={end.isPending && end.variables === rider.id}
                        onClick={async () => {
                          if (
                            await confirm({
                              title: `Take ${rider.student.full_name} off the bus from today?`,
                              description: "Invoices already sent stay as they are.",
                              confirmLabel: "Take off the bus",
                            })
                          )
                            end.mutate(rider.id);
                        }}
                      >
                        Take off
                        <span className="sr-only">{` ${rider.student.full_name}`}</span>
                      </Button>
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {changing && (
        <RiderDialog
          open
          onOpenChange={(open) => !open && setChanging(null)}
          routes={routes}
          rider={changing}
        />
      )}
    </>
  );
}

function Riders({ overview }: { overview: TransportOverview }) {
  const { params, change } = useQueryState();
  const query = {
    route: params.get("route") ?? undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const riders = useRiders(query);
  const [typed, setTyped] = useState(query.q ?? "");
  const [adding, setAdding] = useState(false);
  return (
    <section aria-label="Riders" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <form
          role="search"
          className="relative min-w-60 flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            change({ q: typed.trim(), page: "" });
          }}
        >
          <label htmlFor="riders-q" className="sr-only">
            Student name or admission number
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
          />
          <Input
            id="riders-q"
            type="search"
            className="ps-11"
            placeholder="Student name or admission number"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            onBlur={() => change({ q: typed.trim(), page: "" })}
          />
        </form>
        <NativeSelect
          aria-label="Route"
          className="w-auto min-w-44"
          value={query.route ?? ""}
          onChange={(event) => change({ route: event.target.value, page: "" })}
        >
          <option value="">Every route</option>
          {overview.routes.map((route) => (
            <option key={route.id} value={route.id}>
              {route.name}
            </option>
          ))}
        </NativeSelect>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" /> Add rider
        </Button>
      </div>
      <div className="mt-5">
        {riders.isPending ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : riders.isError ? (
          <Alert tone="danger" role="alert">
            {riders.error.message}
          </Alert>
        ) : riders.data.results.length === 0 ? (
          <p className="py-8 text-center font-sans text-body-sm text-muted">
            {query.q || query.route ? "No riders match." : "Nobody rides the bus yet."}
          </p>
        ) : (
          <>
            <RiderTable riders={riders.data.results} routes={overview.routes} office />
            {riders.data.total_pages > 1 && (
              <Pagination
                className="mt-4"
                page={riders.data.page}
                pageSize={riders.data.page_size}
                count={riders.data.count}
                totalPages={riders.data.total_pages}
                noun="riders"
                onPageChange={(next) => change({ page: String(next) })}
              />
            )}
          </>
        )}
      </div>
      {adding && (
        <RiderDialog
          open
          onOpenChange={setAdding}
          routes={overview.routes}
          routeId={query.route ?? ""}
        />
      )}
    </section>
  );
}

// --- vehicles -------------------------------------------------------------------------------

function VehicleDialog({ onClose, vehicle }: { onClose: () => void; vehicle?: Vehicle }) {
  const save = useSaveVehicle();
  const [values, setValues] = useState(() => ({
    name: vehicle?.name ?? "",
    registration: vehicle?.registration ?? "",
    capacity: String(vehicle?.capacity ?? 30),
    notes: vehicle?.notes ?? "",
    active: vehicle?.active ?? true,
  }));
  const set = (key: keyof typeof values, value: string | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={vehicle ? "Change vehicle" : "Add a vehicle"}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(
              {
                id: vehicle?.id,
                body: {
                  name: values.name.trim(),
                  registration: values.registration.trim().toUpperCase(),
                  capacity: Number(values.capacity),
                  notes: values.notes.trim(),
                  active: values.active,
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="vehicle-name" label="Name" required>
                {(control) => (
                  <Input
                    {...control}
                    required
                    maxLength={60}
                    placeholder="Bus 1"
                    value={values.name}
                    onChange={(event) => set("name", event.target.value)}
                  />
                )}
              </Field>
              <Field id="vehicle-registration" label="Registration" optional>
                {(control) => (
                  <Input
                    {...control}
                    maxLength={20}
                    placeholder="GR 1234-24"
                    value={values.registration}
                    onChange={(event) => set("registration", event.target.value)}
                  />
                )}
              </Field>
              <Field id="vehicle-capacity" label="Seats" required>
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    required
                    min={1}
                    max={120}
                    value={values.capacity}
                    onChange={(event) => set("capacity", event.target.value)}
                  />
                )}
              </Field>
            </div>
            <Field id="vehicle-notes" label="Notes" optional>
              {(control) => (
                <Textarea
                  {...control}
                  rows={2}
                  maxLength={300}
                  placeholder="Insurance and roadworthy dates, for example"
                  value={values.notes}
                  onChange={(event) => set("notes", event.target.value)}
                />
              )}
            </Field>
            {vehicle && (
              <Switch
                label="In use"
                checked={values.active}
                onCheckedChange={(checked) => set("active", checked)}
              />
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {vehicle ? "Save vehicle" : "Add vehicle"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Vehicles({ overview }: { overview: TransportOverview }) {
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Vehicle | "new" | null>(null);
  const remove = useDeleteVehicle();
  const used = (vehicle: Vehicle) =>
    overview.routes.filter((route) => route.vehicle?.id === vehicle.id).map((route) => route.name);
  return (
    <section aria-label="Vehicles" className={card}>
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" /> Add vehicle
        </Button>
      </div>
      {remove.isError && (
        <Alert tone="danger" role="alert" className="mt-4">
          {failureText(remove.error)}
        </Alert>
      )}
      {overview.vehicles.length === 0 ? (
        <p className="py-8 text-center font-sans text-body-sm text-muted">No vehicles yet.</p>
      ) : (
        <div className="relative -mx-3 mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem]">
            <caption className="sr-only">Vehicles</caption>
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Vehicle</th>
                <th className={th}>Seats</th>
                <th className={th}>Routes</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {overview.vehicles.map((vehicle) => (
                <tr key={vehicle.id} className="border-b border-line last:border-0">
                  <td className={td}>
                    <span className="font-bold">{vehicle.name}</span>
                    {!vehicle.active && <Badge className="ms-2">Not in use</Badge>}
                    {vehicle.registration && (
                      <span className="block text-ink-soft">{vehicle.registration}</span>
                    )}
                    {vehicle.notes && <span className="block text-ink-soft">{vehicle.notes}</span>}
                  </td>
                  <td className={td}>{vehicle.capacity}</td>
                  <td className={td}>{used(vehicle).join(", ") || "—"}</td>
                  <td className={cn(td, "text-right")}>
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing(vehicle)}>
                        Change
                        <span className="sr-only">{` ${vehicle.name}`}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          if (
                            await confirm({
                              title: `Delete ${vehicle.name}?`,
                              confirmLabel: "Delete vehicle",
                            })
                          )
                            remove.mutate(vehicle.id);
                        }}
                      >
                        Delete
                        <span className="sr-only">{` ${vehicle.name}`}</span>
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <VehicleDialog
          vehicle={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

// --- families -------------------------------------------------------------------------------

function boardedText(value: boolean | null, trip: string) {
  if (value === null) return `${trip}: not taken yet`;
  return value ? `${trip}: on the bus` : `${trip}: didn’t board`;
}

function FamilyRides({ parent }: { parent: boolean }) {
  const rides = useMyRides(true);
  if (rides.isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (rides.isError)
    return (
      <Alert tone="danger" role="alert">
        {rides.error.message}
      </Alert>
    );
  if (rides.data.results.length === 0) {
    return (
      <p className={cn(card, "py-10 text-center font-sans text-body-sm text-muted")}>
        {parent
          ? "None of your children ride the school bus. Speak to the school office to arrange it."
          : "You don’t ride the school bus."}
      </p>
    );
  }
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {rides.data.results.map((ride) => {
        const route = ride.route_detail;
        return (
          <li key={ride.id} className={cn(card, "flex flex-col gap-4")}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
                <Bus aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-title text-ink">
                  {parent ? ride.student.full_name : route.name}
                </h2>
                <p className="font-sans text-body-sm text-ink-soft">
                  {parent ? `${route.name} · ${ride.direction_label}` : ride.direction_label}
                </p>
              </div>
            </div>
            <dl className="grid gap-2 font-sans text-body-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Stop</dt>
                <dd className="text-ink">
                  {ride.stop
                    ? [
                        ride.stop.name,
                        ride.stop.pickup_at && ride.direction !== "afternoon"
                          ? `pick-up ${ride.stop.pickup_at}`
                          : "",
                        ride.stop.dropoff_at && ride.direction !== "morning"
                          ? `drop-off ${ride.stop.dropoff_at}`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : "Not set"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Bus</dt>
                <dd className="text-ink">
                  {route.vehicle
                    ? [route.vehicle.name, route.vehicle.registration].filter(Boolean).join(" · ")
                    : "Not set"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Driver</dt>
                <dd className="text-ink">{crewLine(route.driver)}</dd>
              </div>
              <div>
                <dt className="text-muted">Attendant</dt>
                <dd className="text-ink">{crewLine(route.attendant)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2" aria-label="Today">
              {ride.direction !== "afternoon" && (
                <Badge
                  tone={
                    ride.today.morning === null
                      ? "neutral"
                      : ride.today.morning
                        ? "success"
                        : "warning"
                  }
                >
                  {boardedText(ride.today.morning, "This morning")}
                </Badge>
              )}
              {ride.direction !== "morning" && (
                <Badge
                  tone={
                    ride.today.afternoon === null
                      ? "neutral"
                      : ride.today.afternoon
                        ? "success"
                        : "warning"
                  }
                >
                  {boardedText(ride.today.afternoon, "This afternoon")}
                </Badge>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// --- the page -------------------------------------------------------------------------------

function Transport() {
  const { account } = useSession();
  const { params, change } = useQueryState();
  const overview = useTransport();
  const [addingRoute, setAddingRoute] = useState(false);
  const family = account.role.kind !== "staff";
  const office = overview.data?.manages ?? false;
  const tabs: { key: Tab; label: string }[] = [
    { key: "routes", label: "Routes" },
    { key: "riders", label: "Riders" },
    { key: "vehicles", label: "Vehicles" },
  ];
  const asked = params.get("tab");
  const tab = tabs.find((item) => item.key === asked)?.key ?? "routes";
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title={family ? (account.role.kind === "parent" ? "School bus" : "Your bus") : "Transport"}
        description={
          family
            ? "The route, stop and crew, and whether the bus register shows them on board today."
            : office
              ? "Routes and stops, who rides, the buses and each trip’s boarding register."
              : "The routes you work, and each trip’s boarding register."
        }
        actions={
          office ? (
            <Button onClick={() => setAddingRoute(true)}>
              <Plus aria-hidden="true" /> Add route
            </Button>
          ) : undefined
        }
      />
      {family ? (
        <FamilyRides parent={account.role.kind === "parent"} />
      ) : overview.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : overview.isError ? (
        <Alert tone="danger" role="alert">
          {overview.error.message}
        </Alert>
      ) : !office ? (
        <RouteCards routes={overview.data.routes} office={false} />
      ) : (
        <div className="flex flex-col gap-6">
          {overview.data.summary && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Routes running" value={String(overview.data.summary.routes)} />
              <StatCard label="Riders" value={String(overview.data.summary.riders)} bar="green" />
              <StatCard
                label="Seats"
                value={String(overview.data.summary.seats)}
                detail={`${overview.data.summary.vehicles} vehicles`}
                bar={overview.data.summary.riders > overview.data.summary.seats ? "red" : "gold"}
              />
              <StatCard
                label="Seats free"
                value={String(
                  Math.max(0, overview.data.summary.seats - overview.data.summary.riders),
                )}
                bar="ink"
              />
            </div>
          )}
          <nav aria-label="Transport" className="tab-strip">
            <ul className="flex min-w-max gap-2">
              {tabs.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={item.key === tab ? "page" : undefined}
                    onClick={() =>
                      change({
                        tab: item.key === "routes" ? "" : item.key,
                        q: "",
                        page: "",
                        route: "",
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
          {tab === "routes" && <RouteCards routes={overview.data.routes} office />}
          {tab === "riders" && <Riders key="riders" overview={overview.data} />}
          {tab === "vehicles" && <Vehicles overview={overview.data} />}
        </div>
      )}
      {addingRoute && overview.data && (
        <RouteDialog open onOpenChange={setAddingRoute} overview={overview.data} />
      )}
    </>
  );
}

/** Transport (/transport): the office's routes, riders and vehicles; crews see their routes,
 * families their children's rides. */
export function TransportPage() {
  return (
    <RequiresAccess module="transport">
      <Transport />
    </RequiresAccess>
  );
}
