"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { useConfirm } from "@repo/ui/confirm";
import { useState } from "react";

import { useExeatAction, type Exeat, type Hostel } from "./api";
import { ExeatDialog, failureText } from "./dialogs";
import { exeatBadge, moment } from "./hostel";

export const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";
export const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";
export const card = "rounded-2xl border border-line bg-surface-raised p-5";

/** Exeats with what the house staff can do to each: mark left or back, extend, cancel. */
export function ExeatTable({
  exeats,
  runs,
  showHostel = true,
}: {
  exeats: Exeat[];
  /** The hostels this person runs (grants and marks exeats in). */
  runs: Hostel[];
  showHostel?: boolean;
}) {
  const confirm = useConfirm();
  const action = useExeatAction();
  const [changing, setChanging] = useState<Exeat | null>(null);
  const can = (exeat: Exeat) => runs.some((hostel) => hostel.id === exeat.hostel.id);
  const anyActions = exeats.some(can);
  return (
    <>
      {action.isError && (
        <Alert tone="danger" role="alert" className="mb-4">
          {failureText(action.error)}
        </Alert>
      )}
      <div className="relative -mx-3 overflow-x-auto">
        <table className="w-full min-w-[44rem]">
          <caption className="sr-only">Exeats</caption>
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Student</th>
              <th className={th}>Leaves</th>
              <th className={th}>Due back</th>
              <th className={th}>Status</th>
              {anyActions && (
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {exeats.map((exeat) => {
              const badge = exeatBadge(exeat);
              const busy = action.isPending && action.variables?.id === exeat.id;
              const name = exeat.student.full_name;
              return (
                <tr key={exeat.id} className="border-b border-line last:border-0">
                  <td className={td}>
                    <span className="font-bold">{name}</span>
                    <span className="block text-ink-soft">
                      {[
                        exeat.student.class_name,
                        showHostel ? exeat.hostel.name : "",
                        exeat.kind_label,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {exeat.collected_by && (
                      <span className="block text-ink-soft">{`Collected by ${exeat.collected_by}`}</span>
                    )}
                  </td>
                  <td className={td}>
                    {moment(exeat.leaves_at)}
                    {exeat.left_at && (
                      <span className="block text-ink-soft">{`Left ${moment(exeat.left_at)}`}</span>
                    )}
                  </td>
                  <td className={cn(td, exeat.late && "font-bold text-danger-ink")}>
                    {moment(exeat.due_back_at)}
                    {exeat.returned_at && (
                      <span className="block font-normal text-ink-soft">
                        {`Back ${moment(exeat.returned_at)}`}
                      </span>
                    )}
                  </td>
                  <td className={td}>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </td>
                  {anyActions && (
                    <td className={cn(td, "text-right")}>
                      {can(exeat) && (
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          {exeat.status === "granted" && (
                            <>
                              <Button
                                size="sm"
                                loading={busy && action.variables?.action === "left"}
                                onClick={() => action.mutate({ id: exeat.id, action: "left" })}
                              >
                                Left
                                <span className="sr-only">{` ${name}`}</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setChanging(exeat)}
                              >
                                Change
                                <span className="sr-only">{` ${name}`}</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                loading={busy && action.variables?.action === "cancel"}
                                onClick={async () => {
                                  if (
                                    await confirm({
                                      title: `Cancel ${name}’s exeat?`,
                                      confirmLabel: "Cancel the exeat",
                                      cancelLabel: "Keep it",
                                    })
                                  )
                                    action.mutate({ id: exeat.id, action: "cancel" });
                                }}
                              >
                                Cancel
                                <span className="sr-only">{` ${name}’s exeat`}</span>
                              </Button>
                            </>
                          )}
                          {exeat.status === "out" && (
                            <>
                              <Button
                                size="sm"
                                loading={busy}
                                onClick={() => action.mutate({ id: exeat.id, action: "back" })}
                              >
                                Back
                                <span className="sr-only">{` ${name}`}</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setChanging(exeat)}
                              >
                                Extend
                                <span className="sr-only">{` ${name}’s exeat`}</span>
                              </Button>
                            </>
                          )}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {changing && (
        <ExeatDialog hostels={runs} exeat={changing} onClose={() => setChanging(null)} />
      )}
    </>
  );
}
