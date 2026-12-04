"use client";

import { Avatar } from "@repo/ui/avatar";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";

import { signOut } from "@/features/auth/api";
import { useSession } from "@/features/auth/session";

/** Name and role in the top bar; opens to "Sign out". */
export function UserMenu() {
  const { staff } = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const [leaving, setLeaving] = useState(false);

  async function leave() {
    setLeaving(true);
    try {
      await signOut();
    } finally {
      // Whatever the API said, nothing from this session stays in memory.
      client.clear();
      router.replace("/sign-in");
    }
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="hover-tint flex min-h-11 items-center gap-3 rounded-lg px-2 text-left">
        <Avatar name={staff.full_name} colorKey={staff.id} />
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="font-sans text-label font-bold text-ink">{staff.full_name}</span>
          <span className="font-sans text-caption text-muted">{staff.role_label}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted" />
        <span className="sr-only">Account menu</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-xl border border-line bg-surface-raised p-1.5 shadow-lg"
        >
          <div className="px-3 py-2">
            <p className="font-sans text-label font-bold text-ink">{staff.full_name}</p>
            <p className="font-sans text-caption break-all text-muted">{staff.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item
            disabled={leaving}
            onSelect={() => void leave()}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 font-sans text-body-sm text-ink outline-none data-[highlighted]:bg-surface-muted"
          >
            <LogOut aria-hidden="true" className="size-4" />
            {leaving ? "Signing out…" : "Sign out"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
