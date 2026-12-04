"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Skeleton } from "@repo/ui/skeleton";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { useCatalogue, useRoles } from "@/features/settings/api";
import { matrixRows, samePermissions } from "@/features/settings/roles";
import { FALLBACK_ERROR } from "@/lib/api";

import { useUpdateStaff, type StaffMember } from "./api";
import { combined, difference, tick, tweakCount, type Tweaks } from "./permission-tweaks";

const MARK = {
  added: { text: "+", label: "added for them", cell: "bg-success-soft" },
  removed: { text: "−", label: "taken away from them", cell: "bg-danger-soft" },
} as const;

function Matrix({ member, onDone }: { member: StaffMember; onDone: (saved: boolean) => void }) {
  const roles = useRoles();
  const catalogue = useCatalogue();
  const save = useUpdateStaff(member.id);
  const [tweaks, setTweaks] = useState<Tweaks>({
    extra: member.permissions?.extra ?? {},
    removed: member.permissions?.removed ?? {},
  });

  if (roles.isPending || catalogue.isPending) return <Skeleton className="h-64 rounded-xl" />;
  if (roles.isError || catalogue.isError) {
    return (
      <Alert tone="danger" role="alert">
        {(roles.error ?? catalogue.error)?.message || FALLBACK_ERROR}
      </Alert>
    );
  }
  const role = roles.data.find((item) => item.key === member.role?.key);
  if (!role) return <Alert tone="danger">This role no longer exists.</Alert>;

  const base = role.permissions;
  const now = combined(base, tweaks);
  const { on } = matrixRows(catalogue.data);
  const actions = catalogue.data.actions;
  const changes = tweakCount(tweaks);
  const unchanged =
    samePermissions(tweaks.extra, member.permissions?.extra ?? {}) &&
    samePermissions(tweaks.removed, member.permissions?.removed ?? {});

  return (
    <>
      <DialogBody>
        <p className="font-sans text-body-sm text-ink-soft">
          {`Ticks start from the ${role.name} role. A change here is for ${member.full_name} only; it applies from their next page.`}
        </p>
        <div className="relative -mx-2 mt-3 max-h-[55vh] overflow-auto">
          <table className="w-full min-w-[32rem] border-collapse font-sans">
            <caption className="sr-only">{`What ${member.full_name} can do`}</caption>
            <thead className="sticky top-0 bg-surface-raised">
              <tr className="border-b border-line text-micro tracking-[0.08em] text-ink-soft uppercase">
                <th scope="col" className="px-2 py-3 text-left font-bold">
                  Module
                </th>
                {actions.map((action) => (
                  <th key={action.key} scope="col" className="px-2 py-3 text-center font-bold">
                    {action.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {on.map((module) => (
                <tr key={module.key} className="border-b border-line">
                  <th
                    scope="row"
                    className="px-2 py-3 text-left text-body-sm font-semibold text-ink"
                  >
                    {module.label}
                  </th>
                  {actions.map((action) => {
                    if (!module.actions.includes(action.key)) {
                      return (
                        <td key={action.key} className="px-2 py-2 text-center text-muted">
                          <span aria-hidden="true">—</span>
                        </td>
                      );
                    }
                    const diff = difference(base, tweaks, module.key, action.key);
                    const mark = diff ? MARK[diff] : null;
                    return (
                      <td key={action.key} className={cn("px-2 py-2 text-center", mark?.cell)}>
                        <span className="inline-flex items-center gap-1">
                          <input
                            type="checkbox"
                            aria-label={`${action.label} ${module.label}${mark ? ` (${mark.label})` : ""}`}
                            checked={now[module.key]?.includes(action.key) ?? false}
                            onChange={(event) =>
                              setTweaks(
                                tick(base, tweaks, module.key, action.key, event.target.checked),
                              )
                            }
                            className="size-5 cursor-pointer accent-success"
                          />
                          {mark && (
                            <span aria-hidden="true" className="w-2 font-bold text-ink-soft">
                              {mark.text}
                            </span>
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-sans text-caption text-muted">
          + added for them · − taken away from them. Modules that are off keep what’s set.
        </p>
        {save.isError && (
          <Alert tone="danger" role="alert" className="mt-3">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
      </DialogBody>
      <DialogFooter>
        {changes > 0 && (
          <Button variant="ghost" onClick={() => setTweaks({ extra: {}, removed: {} })}>
            Back to the role
          </Button>
        )}
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button
          disabled={unchanged}
          loading={save.isPending}
          loadingText="Saving…"
          onClick={() =>
            save.mutate(
              { extra_permissions: tweaks.extra, removed_permissions: tweaks.removed },
              { onSuccess: () => onDone(true) },
            )
          }
        >
          Save
        </Button>
      </DialogFooter>
    </>
  );
}

/** "Change what they can do" on a staff member's Access tab (G4). */
export function PermissionsButton({ member }: { member: StaffMember }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <SlidersHorizontal aria-hidden="true" /> Change what they can do
        </Button>
        <DialogContent
          title={`What ${member.full_name} can do`}
          description="Give or take away single permissions on top of their role."
          size="lg"
        >
          {open && (
            <Matrix
              member={member}
              onDone={(done) => {
                setOpen(false);
                setSaved(done);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <span role="status" className="font-sans text-body-sm text-success">
        {saved ? "Saved. It applies from their next page." : ""}
      </span>
    </div>
  );
}
