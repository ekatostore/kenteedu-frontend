"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { StudentPicker, type PickedStudent } from "@/features/guardians/student-picker";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth } from "@/lib/format";

import {
  useAddRider,
  useChangeRider,
  useRiders,
  useRoute,
  useTransport,
  type Rider,
  type Route,
} from "./api";
import { DIRECTIONS } from "./transport";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

/** Put a student on a route, or change a rider's route, stop or direction. */
export function RiderDialog({
  open,
  onOpenChange,
  routes,
  rider,
  routeId = "",
  student: given,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routes: Route[];
  /** Changing this rider; leave out to add one. */
  rider?: Rider;
  /** Start on this route when adding. */
  routeId?: string;
  /** Adding this student (from their profile). */
  student?: PickedStudent;
}) {
  const [student, setStudent] = useState<PickedStudent[]>(given ? [given] : []);
  const [route, setRoute] = useState(rider?.route.id ?? routeId);
  const [stop, setStop] = useState(rider?.stop?.id ?? "");
  const [direction, setDirection] = useState(rider?.direction ?? "both");
  const detail = useRoute(route, open && Boolean(route));
  const add = useAddRider();
  const change = useChangeRider();
  const saving = rider ? change : add;
  const full = saving.error instanceof ApiError && saving.error.code === "route_full";
  const live = routes.filter((item) => item.active || item.id === rider?.route.id);

  const save = (overCapacity: boolean) => {
    const done = { onSuccess: () => onOpenChange(false) };
    const body = { route, stop: stop || null, direction, over_capacity: overCapacity };
    if (rider) change.mutate({ id: rider.id, body }, done);
    else add.mutate({ ...body, student: student[0]?.id }, done);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={
          rider
            ? `Change ${rider.student.full_name}’s ride`
            : given
              ? `Put ${given.name} on the bus`
              : "Put a student on the bus"
        }
        description={
          rider
            ? "Moving to another route ends this ride today and starts the new one, so the fees follow."
            : "They’re billed the route’s fare from the next invoices."
        }
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save(false);
          }}
        >
          <DialogBody>
            {saving.isError && (
              <Alert tone={full ? "warning" : "danger"} role="alert">
                {message(saving.error)}
                {full && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => save(true)}
                  >
                    Add anyway
                  </Button>
                )}
              </Alert>
            )}
            {!rider && !given && (
              <StudentPicker
                idPrefix="rider-student"
                label="Student"
                single
                picked={student}
                onChange={setStudent}
              />
            )}
            <Field id="rider-route" label="Route">
              {(control) => (
                <NativeSelect
                  {...control}
                  required
                  value={route}
                  onChange={(event) => {
                    setRoute(event.target.value);
                    setStop("");
                    saving.reset();
                  }}
                >
                  <option value="">Choose a route</option>
                  {live.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field id="rider-stop" label="Stop" optional>
              {(control) => (
                <NativeSelect
                  {...control}
                  value={stop}
                  disabled={!route}
                  onChange={(event) => setStop(event.target.value)}
                >
                  <option value="">No stop set</option>
                  {(detail.data?.stops ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field
              id="rider-direction"
              label="Rides"
              hint="One way pays the route’s one-way fare, if it has one."
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  value={direction}
                  onChange={(event) => setDirection(event.target.value)}
                >
                  {DIRECTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!route || (!rider && student.length === 0)}
              loading={saving.isPending}
              loadingText="Saving…"
            >
              {rider ? "Save changes" : "Add rider"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const day = (value: string) => `${dayMonth(value)} ${value.slice(0, 4)}`;

/** The Bus tab on a student's profile: their rides, current and past. */
export function StudentRides({ studentId, name }: { studentId: string; name: string }) {
  const rides = useRiders({ student: studentId });
  const overview = useTransport();
  const [adding, setAdding] = useState(false);
  const office = overview.data?.manages ?? false;
  const current = rides.data?.results.find((ride) => ride.ends_on === null);
  return (
    <section
      aria-label="School bus"
      className="rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">School bus</h2>
        {office && !current && rides.data && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" /> Put on the bus
          </Button>
        )}
      </div>
      <div className="mt-4">
        {rides.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : rides.isError ? (
          <Alert tone="danger" role="alert">
            {rides.error.message}
          </Alert>
        ) : rides.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">{`${name} doesn’t ride the school bus.`}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {rides.data.results.map((ride) => (
              <li key={ride.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col font-sans">
                  <Link
                    href={`/transport/routes/${ride.route.id}`}
                    className="text-body font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {ride.route.name}
                  </Link>
                  <span className="text-body-sm text-ink-soft">
                    {[ride.stop?.name, ride.direction_label].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="font-sans text-body-sm text-ink-soft">
                  {ride.ends_on
                    ? `${day(ride.starts_on)} – ${day(ride.ends_on)}`
                    : `Since ${day(ride.starts_on)}`}
                </span>
                {ride.ends_on === null && <Badge tone="success">Riding</Badge>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {adding && overview.data && (
        <RiderDialog
          open
          onOpenChange={setAdding}
          routes={overview.data.routes}
          student={{ id: studentId, name, detail: "" }}
        />
      )}
    </section>
  );
}
