"use client";

import { Alert } from "@repo/ui/alert";
import { Skeleton } from "@repo/ui/skeleton";

import { useMovements } from "./api";
import { MovementTable } from "./inventory-page";

/** The Items tab on a student's profile: uniforms, books and kit the store gave them. */
export function StudentItems({ studentId, name }: { studentId: string; name: string }) {
  const movements = useMovements({ student: studentId });
  return (
    <section aria-label="Items" className="rounded-2xl border border-line bg-surface-raised p-5">
      <h2 className="font-display text-title text-ink">Items from the store</h2>
      <div className="mt-4">
        {movements.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : movements.isError ? (
          <Alert tone="danger" role="alert">
            {movements.error.message}
          </Alert>
        ) : movements.data.results.length === 0 ? (
          <p className="font-sans text-body-sm text-muted">{`Nothing issued to ${name}.`}</p>
        ) : (
          <MovementTable movements={movements.data.results} />
        )}
      </div>
    </section>
  );
}
