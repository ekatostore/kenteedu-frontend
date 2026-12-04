"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ClipboardCheck,
  DoorOpen,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RequiresAccess } from "@/features/shell/status-pages";

import {
  useDeleteHostel,
  useExeats,
  useHostel,
  useHostels,
  useSaveHostel,
  type HostelDetail,
} from "./api";
import { BoarderDialog, ExeatDialog, HostelDialog, failureText } from "./dialogs";
import { ExeatTable, card } from "./exeats";
import { feeText, roomsBody, type RoomRow } from "./hostel";
import { BoarderTable, runnable, staffLine } from "./hostel-page";

function Rooms({ hostel, office }: { hostel: HostelDetail; office: boolean }) {
  const save = useSaveHostel();
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<(RoomRow & { key: string })[]>([]);

  const start = () => {
    setRows(
      hostel.rooms.map((room) => ({
        key: room.id,
        id: room.id,
        name: room.name,
        beds: String(room.beds),
      })),
    );
    save.reset();
    setEditing(true);
  };
  const set = (index: number, key: keyof RoomRow, value: string) =>
    setRows((current) => current.map((row, at) => (at === index ? { ...row, [key]: value } : row)));
  const move = (index: number, by: number) =>
    setRows((current) => {
      const next = [...current];
      const [row] = next.splice(index, 1);
      if (row) next.splice(index + by, 0, row);
      return next;
    });

  return (
    <section aria-labelledby="rooms-heading" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="rooms-heading" className="font-sans text-title text-ink">
          Rooms
        </h2>
        {office && !editing && (
          <Button size="sm" variant="outline" onClick={start}>
            {hostel.rooms.length ? "Change rooms" : "Add rooms"}
          </Button>
        )}
      </div>
      {!editing ? (
        hostel.rooms.length === 0 ? (
          <p className="mt-4 font-sans text-body-sm text-muted">No rooms set.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {hostel.rooms.map((room) => {
              const taken = room.taken ?? 0;
              return (
                <li
                  key={room.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 font-sans text-body-sm"
                >
                  <span className="font-bold text-ink">{room.name}</span>
                  <Badge
                    tone={
                      taken > room.beds ? "danger" : taken === room.beds ? "neutral" : "success"
                    }
                  >
                    {`${taken} of ${room.beds} beds`}
                  </Badge>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(
              { id: hostel.id, body: { rooms: roomsBody(rows) } },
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
            Boarders in a room you remove stay in the hostel with no room.
          </p>
          <ol className="flex flex-col gap-3">
            {rows.map((row, index) => (
              <li
                key={row.key}
                className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end"
              >
                <label className="flex flex-col gap-1 font-sans text-label text-ink">
                  Room
                  <Input
                    value={row.name}
                    maxLength={40}
                    placeholder="Room 4"
                    onChange={(event) => set(index, "name", event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 font-sans text-label text-ink">
                  Beds
                  <Input
                    type="number"
                    min={1}
                    max={200}
                    value={row.beds}
                    onChange={(event) => set(index, "beds", event.target.value)}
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
                    <span className="sr-only">{`Move ${row.name || `room ${index + 1}`} up`}</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                    <span className="sr-only">{`Move ${row.name || `room ${index + 1}`} down`}</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setRows((current) => current.filter((_, at) => at !== index))}
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="sr-only">{`Remove ${row.name || `room ${index + 1}`}`}</span>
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
                    name: `Room ${current.length + 1}`,
                    beds: current.at(-1)?.beds ?? "8",
                  },
                ])
              }
            >
              <Plus aria-hidden="true" /> Add a room
            </Button>
            <span className="flex gap-3">
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending} loadingText="Saving…">
                Save rooms
              </Button>
            </span>
          </div>
        </form>
      )}
    </section>
  );
}

function HostelView({ id }: { id: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const hostel = useHostel(id);
  const overview = useHostels();
  const exeats = useExeats({ hostel: id, show: "current" });
  const remove = useDeleteHostel();
  const [dialog, setDialog] = useState<"" | "edit" | "bed" | "exeat">("");
  const office = overview.data?.manages ?? false;

  if (hostel.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (hostel.isError) {
    return (
      <Alert tone="danger" role="alert">
        {hostel.error.message}
      </Alert>
    );
  }
  const data = hostel.data;
  const runs = overview.data ? runnable(overview.data) : [];
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/hostel" className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft aria-hidden="true" className="size-4" /> Hostel
          </Link>
        }
        title={data.name}
        description={data.notes || undefined}
        actions={
          <span className="flex flex-wrap gap-3">
            {data.runs && data.active && (
              <>
                <Button asChild>
                  <Link href={`/hostel/${data.id}/roll-call`}>
                    <ClipboardCheck aria-hidden="true" /> Roll call
                  </Link>
                </Button>
                <Button variant="outline" onClick={() => setDialog("exeat")}>
                  <DoorOpen aria-hidden="true" /> Grant exeat
                </Button>
              </>
            )}
            {office && (
              <Button variant="outline" onClick={() => setDialog("edit")}>
                Change hostel
              </Button>
            )}
          </span>
        }
      />
      <div className="flex flex-col gap-6">
        {!data.active && <Alert tone="warning">This hostel isn’t in use.</Alert>}
        <section aria-label="About the hostel" className={card}>
          <dl className="grid gap-4 font-sans text-body-sm sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <dt className="text-muted">For</dt>
              <dd className="text-ink">{data.gender_label}</dd>
            </div>
            <div>
              <dt className="text-muted">Housemaster or housemistress</dt>
              <dd className="text-ink">{staffLine(data.master)}</dd>
            </div>
            <div>
              <dt className="text-muted">House staff</dt>
              <dd className="text-ink">
                {(data.staff ?? []).map((person) => person.full_name).join(", ") || "—"}
              </dd>
            </div>
            {office && (
              <div>
                <dt className="text-muted">Boarding fee a term</dt>
                <dd className="text-ink">
                  {feeText(data.fee) || "The fee structure’s Boarders amount"}
                </dd>
              </div>
            )}
          </dl>
        </section>
        <Rooms hostel={data} office={office} />
        {(exeats.data?.results.length ?? 0) > 0 && (
          <section aria-labelledby="exeats-heading" className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="exeats-heading" className="font-sans text-title text-ink">
                Exeats now
              </h2>
              <Link
                href={`/hostel?tab=exeats&hostel=${data.id}`}
                className="font-sans text-body-sm font-bold text-ink underline-offset-2 hover:underline"
              >
                All exeats
              </Link>
            </div>
            <div className="mt-4">
              <ExeatTable exeats={exeats.data?.results ?? []} runs={runs} showHostel={false} />
            </div>
          </section>
        )}
        <section aria-labelledby="boarders-heading" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="boarders-heading" className="font-sans text-title text-ink">
              Boarders
            </h2>
            <span className="flex flex-wrap items-center gap-3">
              <Badge
                tone={
                  (data.beds ?? 0) > 0 && data.boarder_list.length > (data.beds ?? 0)
                    ? "danger"
                    : "neutral"
                }
              >
                {`${data.boarder_list.length} of ${data.beds ?? 0} beds`}
              </Badge>
              {office && data.active && (
                <Button size="sm" onClick={() => setDialog("bed")}>
                  <Plus aria-hidden="true" /> Give a bed
                </Button>
              )}
            </span>
          </div>
          <div className="mt-4">
            {data.boarder_list.length === 0 ? (
              <p className="py-6 text-center font-sans text-body-sm text-muted">
                Nobody boards here yet.
              </p>
            ) : (
              <BoarderTable
                boarders={data.boarder_list}
                hostels={overview.data?.hostels ?? []}
                office={office}
                showHostel={false}
              />
            )}
          </div>
        </section>
        {office && (
          <section aria-label="Delete the hostel" className="flex flex-col items-start gap-3">
            {remove.isError && (
              <Alert tone="danger" role="alert">
                {failureText(remove.error)}
              </Alert>
            )}
            <Button
              variant="ghost"
              loading={remove.isPending}
              onClick={async () => {
                if (await confirm({ title: `Delete ${data.name}?`, confirmLabel: "Delete hostel" }))
                  remove.mutate(data.id, { onSuccess: () => router.push("/hostel") });
              }}
            >
              <Trash2 aria-hidden="true" /> Delete hostel
            </Button>
          </section>
        )}
      </div>
      {dialog === "edit" && overview.data && (
        <HostelDialog overview={overview.data} hostel={data} onClose={() => setDialog("")} />
      )}
      {dialog === "bed" && (
        <BoarderDialog
          hostels={overview.data?.hostels ?? []}
          hostelId={data.id}
          onClose={() => setDialog("")}
        />
      )}
      {dialog === "exeat" && (
        <ExeatDialog
          hostels={runs.length ? runs : [data]}
          hostelId={data.id}
          onClose={() => setDialog("")}
        />
      )}
    </>
  );
}

/** A hostel (/hostel/[id]): its staff, rooms, boarders and current exeats. */
export function HostelDetailPage({ id }: { id: string }) {
  return (
    <RequiresAccess module="hostel">
      <HostelView id={id} />
    </RequiresAccess>
  );
}
