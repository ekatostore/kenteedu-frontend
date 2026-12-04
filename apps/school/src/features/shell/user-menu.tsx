"use client";

import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { useConfirm } from "@repo/ui/confirm";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, CloudUpload, Download, LogOut, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";

import { signOut } from "@/features/auth/api";
import { useSession } from "@/features/auth/session";
import { leaveDevice } from "@/features/offline/leave";
import { changesText } from "@/features/offline/outbox";
import { items } from "@/features/offline/store";
import { useOutbox } from "@/features/offline/use-outbox";
import { useInstall } from "@/features/pwa/install";

const item =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 font-sans text-body-sm text-ink outline-none data-[highlighted]:bg-surface-muted";

/** Initials, name and role in the top bar (04/01); opens to My profile and Sign out. */
export function UserMenu() {
  const confirm = useConfirm();
  const { account } = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const [leaving, setLeaving] = useState(false);
  const waiting = useOutbox().items.length;
  const install = useInstall();

  async function leave() {
    // Registers or scores saved offline that haven't gone yet would be lost (P1).
    const waiting = (await items()).length;
    if (
      waiting > 0 &&
      !(await confirm({
        title: "Sign out anyway?",
        description: `${changesText(waiting)} on this phone ${waiting === 1 ? "hasn’t" : "haven’t"} been sent to the school yet. Signing out deletes ${waiting === 1 ? "it" : "them"}.`,
        confirmLabel: "Sign out",
      }))
    )
      return;
    setLeaving(true);
    try {
      await signOut();
    } catch {
      // Offline: the session ends on the API when it next sees it; this device forgets now.
    } finally {
      // Whatever the API said, nothing from this session stays in memory or on the device.
      await leaveDevice();
      client.clear();
      router.replace("/sign-in");
    }
  }

  return (
    <>
      <Dialog open={install.helpOpen} onOpenChange={install.setHelpOpen}>
        <DialogContent
          title="Add the app to your Home Screen"
          description={`Open ${account.school.name} like any other app, and get its notifications.`}
        >
          <DialogBody>
            <ol className="flex list-decimal flex-col gap-2 ps-5 font-sans text-body text-ink">
              <li>In Safari, tap the Share button (the square with an arrow).</li>
              <li>Scroll down and tap “Add to Home Screen”.</li>
              <li>Tap “Add”. Then open the app from your Home Screen.</li>
            </ol>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="hover-tint flex min-h-11 items-center gap-3 rounded-lg px-2 text-left">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-accent-soft font-sans text-label font-bold text-accent-ink"
          >
            {account.initials}
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="font-sans text-label font-bold text-ink">{account.full_name}</span>
            <span className="font-sans text-caption text-muted">{account.role.name}</span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 text-muted" />
          <span className="sr-only">Account menu</span>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-60 rounded-xl border border-line bg-surface-raised p-1.5 shadow-lg"
          >
            <div className="px-3 py-2">
              <p className="font-sans text-label font-bold text-ink">{account.full_name}</p>
              <p className="font-sans text-caption break-all text-muted">
                {account.email || account.phone_display}
              </p>
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-line" />
            <DropdownMenu.Item className={item} onSelect={() => router.push("/profile")}>
              <UserRound aria-hidden="true" className="size-4" /> My profile
            </DropdownMenu.Item>
            {waiting > 0 && (
              <DropdownMenu.Item className={item} onSelect={() => router.push("/changes")}>
                <CloudUpload aria-hidden="true" className="size-4" />
                {`Changes on this phone (${waiting})`}
              </DropdownMenu.Item>
            )}
            {install.canInstall && (
              <DropdownMenu.Item className={item} onSelect={() => void install.prompt()}>
                <Download aria-hidden="true" className="size-4" /> Install the app
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item disabled={leaving} onSelect={() => void leave()} className={item}>
              <LogOut aria-hidden="true" className="size-4" />
              {leaving ? "Signing out…" : "Sign out"}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </>
  );
}
