"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";

import { FALLBACK_ERROR } from "@/lib/api";

import { useStaffStatus } from "./api";

export interface StatusChange {
  id: string;
  name: string;
  status: "active" | "on_leave" | "former";
}

const COPY: Record<
  StatusChange["status"],
  { title: (name: string) => string; body: string; button: string; done: string }
> = {
  active: {
    title: (name) => `Mark ${name} as active?`,
    body: "They’re back on the staff list and can be given lessons. A sign-in account suspended when they left is turned back on.",
    button: "Mark as active",
    done: "is active",
  },
  on_leave: {
    title: (name) => `Mark ${name} as on leave?`,
    body: "Their lessons stay on the timetable, flagged as needing cover. They can still sign in.",
    button: "Mark as on leave",
    done: "is on leave",
  },
  former: {
    title: (name) => `Mark ${name} as former staff?`,
    body: "They’re signed out everywhere, their account is suspended and pending invitations stop working. Their records stay, and you can bring them back.",
    button: "Mark as former staff",
    done: "is now former staff",
  },
};

function StatusForm({
  change,
  onDone,
}: {
  change: StatusChange;
  onDone: (message: string) => void;
}) {
  const update = useStaffStatus(change.id);
  const copy = COPY[change.status];
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate(change.status, { onSuccess: () => onDone(`${change.name} ${copy.done}.`) });
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      {update.isError && (
        <DialogBody>
          <Alert tone="danger" role="alert">
            {update.error.message || FALLBACK_ERROR}
          </Alert>
        </DialogBody>
      )}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          variant={change.status === "former" ? "danger" : "primary"}
          loading={update.isPending}
          loadingText="Saving…"
        >
          {copy.button}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Active / on leave / former staff (POST staff/<id>/status/). */
export function StatusDialog({
  change,
  onOpenChange,
  onDone,
}: {
  change: StatusChange | null;
  onOpenChange: (open: boolean) => void;
  onDone: (message: string) => void;
}) {
  const copy = change ? COPY[change.status] : null;
  return (
    <Dialog open={change !== null} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={change && copy ? copy.title(change.name) : "Change status"}
        description={copy?.body}
      >
        {change && (
          <StatusForm
            key={`${change.id}-${change.status}`}
            change={change}
            onDone={(message) => {
              onDone(message);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
