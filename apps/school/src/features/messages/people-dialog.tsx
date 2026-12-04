"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Switch } from "@repo/ui/switch";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import { useAddPeople, useRemovePerson, useUpdateGroup, type Thread } from "./api";
import { PeoplePicker } from "./people-picker";

/** Who's in a conversation; group admins add and remove people; anyone can leave a group. */
export function PeopleDialog({
  thread,
  open,
  onOpenChange,
}: {
  thread: Thread;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { account } = useSession();
  const router = useRouter();
  const id = thread.conversation.id;
  const add = useAddPeople(id);
  const remove = useRemovePerson(id);
  const update = useUpdateGroup(id);
  const [adding, setAdding] = useState<Record<string, string>>({});
  const [leaving, setLeaving] = useState(false);
  const group = thread.conversation.kind === "group";
  const meId = account.id;
  const admin = thread.people.some((person) => person.id === meId && person.is_admin);
  const problem = add.error ?? remove.error ?? update.error;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          add.reset();
          remove.reset();
          update.reset();
          setAdding({});
          setLeaving(false);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title={group ? thread.conversation.title : "People"}
        description={group ? `${thread.people.length} people` : undefined}
      >
        <DialogBody>
          {problem && (
            <Alert tone="danger" role="alert">
              {problem.message || FALLBACK_ERROR}
            </Alert>
          )}
          {group && admin && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
              <div className="font-sans">
                <p className="text-body font-bold text-ink">Only admins can post</p>
                <p className="text-body-sm text-ink-soft">
                  {thread.conversation.admins_only
                    ? "Announcement-style: others can read but not reply."
                    : "Everyone in the group can post."}
                </p>
              </div>
              <Switch
                label="Only admins can post"
                checked={thread.conversation.admins_only}
                disabled={update.isPending}
                onCheckedChange={(checked) => update.mutate({ admins_only: checked })}
              />
            </div>
          )}
          <ul className="flex flex-col">
            {thread.people.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 border-b border-line py-3 last:border-0"
              >
                <Avatar name={person.full_name} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col font-sans">
                  <span className="text-body-sm font-bold text-ink">
                    {person.full_name}
                    {person.id === meId && <span className="font-normal text-muted"> (you)</span>}
                  </span>
                  {person.description && (
                    <span className="truncate text-caption text-muted">{person.description}</span>
                  )}
                </span>
                {person.is_admin && group && <Badge tone="brand">Admin</Badge>}
                {group && admin && person.id !== meId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger-ink"
                    onClick={() => remove.mutate(person.id)}
                  >
                    Remove<span className="sr-only">{` ${person.full_name}`}</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {group && admin && (
            <div className="mt-4 flex flex-col gap-3">
              <label htmlFor="add-people-search" className="font-sans text-label text-ink-soft">
                Add people
              </label>
              <PeoplePicker
                id="add-people-search"
                chosen={adding}
                exclude={thread.people.map((person) => person.id)}
                onChange={setAdding}
              />
              {Object.keys(adding).length > 0 && (
                <Button
                  variant="brand"
                  className="self-start"
                  loading={add.isPending}
                  loadingText="Adding…"
                  onClick={() =>
                    add.mutate(Object.keys(adding), { onSuccess: () => setAdding({}) })
                  }
                >
                  {`Add ${Object.keys(adding).length} ${Object.keys(adding).length === 1 ? "person" : "people"}`}
                </Button>
              )}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          {group &&
            (leaving ? (
              <Button
                variant="danger"
                className="sm:me-auto"
                loading={remove.isPending}
                loadingText="Leaving…"
                onClick={() => remove.mutate(meId, { onSuccess: () => router.push("/messages") })}
              >
                Yes, leave the group
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="text-danger-ink sm:me-auto"
                onClick={() => setLeaving(true)}
              >
                Leave group
              </Button>
            ))}
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
