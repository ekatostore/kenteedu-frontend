"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Skeleton } from "@repo/ui/skeleton";
import { DoorOpen, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { dayMonth } from "@/lib/format";

import { useBoarders, useExeats, useHostels } from "./api";
import { BoarderDialog, ExeatDialog } from "./dialogs";
import { ExeatTable } from "./exeats";
import { runnable } from "./hostel-page";

const day = (value: string) => `${dayMonth(value)} ${value.slice(0, 4)}`;

/** The Hostel tab on a student's profile: where they board (and have), and their exeats. */
export function StudentBoarding({ studentId, name }: { studentId: string; name: string }) {
  const stays = useBoarders({ student: studentId });
  const exeats = useExeats({ student: studentId, show: "all" });
  const overview = useHostels();
  const [dialog, setDialog] = useState<"" | "bed" | "exeat">("");
  const office = overview.data?.manages ?? false;
  const current = stays.data?.results.find((stay) => stay.ends_on === null);
  const runs = overview.data ? runnable(overview.data) : [];
  const canGrant = current !== undefined && runs.some((hostel) => hostel.id === current.hostel.id);
  return (
    <section aria-label="Hostel" className="rounded-2xl border border-line bg-surface-raised p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">Hostel</h2>
        <span className="flex flex-wrap gap-2">
          {canGrant && (
            <Button size="sm" variant="outline" onClick={() => setDialog("exeat")}>
              <DoorOpen aria-hidden="true" /> Grant exeat
            </Button>
          )}
          {office && !current && stays.data && (
            <Button size="sm" variant="outline" onClick={() => setDialog("bed")}>
              <Plus aria-hidden="true" /> Give a bed
            </Button>
          )}
        </span>
      </div>
      <div className="mt-4">
        {stays.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : stays.isError ? (
          <Alert tone="danger" role="alert">
            {stays.error.message}
          </Alert>
        ) : stays.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">{`${name} is a day student.`}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {stays.data.results.map((stay) => (
              <li key={stay.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col font-sans">
                  <Link
                    href={`/hostel/${stay.hostel.id}`}
                    className="text-body font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {stay.hostel.name}
                  </Link>
                  <span className="text-body-sm text-ink-soft">
                    {[stay.room?.name, stay.bed ? `bed ${stay.bed}` : ""]
                      .filter(Boolean)
                      .join(" · ") || "No room yet"}
                  </span>
                </span>
                <span className="font-sans text-body-sm text-ink-soft">
                  {stay.ends_on
                    ? `${day(stay.starts_on)} – ${day(stay.ends_on)}`
                    : `Since ${day(stay.starts_on)}`}
                </span>
                {stay.ends_on === null && <Badge tone="success">Boarding</Badge>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {(exeats.data?.results.length ?? 0) > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-sans text-label text-ink">Exeats</h3>
          <ExeatTable exeats={exeats.data?.results ?? []} runs={runs} />
        </div>
      )}
      {dialog === "bed" && overview.data && (
        <BoarderDialog
          hostels={overview.data.hostels}
          student={{ id: studentId, name, detail: "" }}
          onClose={() => setDialog("")}
        />
      )}
      {dialog === "exeat" && current && (
        <ExeatDialog
          hostels={runs.filter((hostel) => hostel.id === current.hostel.id)}
          hostelId={current.hostel.id}
          studentId={studentId}
          onClose={() => setDialog("")}
        />
      )}
    </section>
  );
}
