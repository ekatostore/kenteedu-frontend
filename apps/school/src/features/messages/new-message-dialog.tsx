"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Textarea } from "@repo/ui/textarea";
import { Check, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import { useQuickGroups, useStartConversation } from "./api";
import {
  MESSAGE_LIMIT,
  memberIds,
  newBody,
  validateNew,
  type NewErrors,
  type NewValues,
} from "./messages";
import { PeoplePicker } from "./people-picker";

const EMPTY: NewValues = {
  kind: "direct",
  name: "",
  people: {},
  groups: [],
  text: "",
  admins_only: false,
};

function NewMessageForm({ onDone }: { onDone: () => void }) {
  const { account } = useSession();
  const router = useRouter();
  const staff = account.role.kind === "staff";
  const start = useStartConversation();
  const quick = useQuickGroups(staff);
  const [values, setValues] = useState<NewValues>(EMPTY);
  const [errors, setErrors] = useState<NewErrors>({});
  const set = (next: Partial<NewValues>) => setValues((current) => ({ ...current, ...next }));
  const groups = quick.data?.results ?? [];
  const members = memberIds(values, values.kind === "group" ? groups : []);

  function submit() {
    const found = validateNew(values, members);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    start.mutate(newBody(values, members), {
      onSuccess: (conversation) => {
        onDone();
        router.push(`/messages/${conversation.id}`);
      },
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        const fields: NewErrors = {};
        if (failure.fieldErrors.name?.[0]) fields.name = failure.fieldErrors.name[0];
        const people = failure.fieldErrors.members?.[0] ?? failure.fieldErrors.to?.[0];
        if (people) fields.people = people;
        setErrors(fields);
      },
    });
  }

  const showError = start.isError && Object.keys(errors).length === 0;
  return (
    <>
      <DialogBody>
        <form
          id="new-message-form"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {showError && (
            <Alert tone="danger" role="alert">
              {start.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          {staff && (
            <FieldSet legend="Kind of conversation">
              <div className="flex flex-wrap gap-x-6">
                {(
                  [
                    ["direct", "Direct message"],
                    ["group", "Group chat"],
                  ] as const
                ).map(([kind, label]) => (
                  <label
                    key={kind}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-sans text-body text-ink"
                  >
                    <input
                      type="radio"
                      name="message-kind"
                      className="size-5 cursor-pointer accent-success"
                      checked={values.kind === kind}
                      onChange={() => {
                        setErrors({});
                        set({ kind, people: kind === "direct" ? {} : values.people, groups: [] });
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </FieldSet>
          )}
          {values.kind === "group" && (
            <Field id="group-name" label="Group name" required error={errors.name}>
              {(props) => (
                <Input
                  {...props}
                  maxLength={80}
                  value={values.name}
                  onChange={(event) => set({ name: event.target.value })}
                />
              )}
            </Field>
          )}
          <FieldSet
            legend={values.kind === "group" ? "Add people" : "To"}
            required
            error={errors.people}
            hint={
              values.kind === "group" && members.length > 0
                ? `${members.length} ${members.length === 1 ? "person" : "people"}`
                : undefined
            }
          >
            <label htmlFor="people-search" className="sr-only">
              Search staff or parents
            </label>
            <PeoplePicker
              id="people-search"
              chosen={values.people}
              single={values.kind === "direct"}
              onChange={(people) => set({ people })}
            />
          </FieldSet>
          {values.kind === "group" && groups.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
              <span>Quick add:</span>
              {groups.map((group) => {
                const on = values.groups.includes(group.key);
                return (
                  <button
                    key={group.key}
                    type="button"
                    aria-pressed={on}
                    className={cn(
                      "hover-tint inline-flex min-h-9 items-center gap-1 rounded-full px-3 font-bold",
                      on ? "bg-brand text-on-dark" : "bg-surface-sunken text-ink",
                    )}
                    onClick={() =>
                      set({
                        groups: on
                          ? values.groups.filter((key) => key !== group.key)
                          : [...values.groups, group.key],
                      })
                    }
                  >
                    {on && <Check aria-hidden="true" className="size-4" />}
                    {`${group.label} (${group.people.length})`}
                  </button>
                );
              })}
            </div>
          )}
          <Field
            id="first-message"
            label={values.kind === "group" ? "First message" : "Message"}
            required={values.kind === "direct"}
            optional={values.kind === "group"}
            error={errors.text}
          >
            {(props) => (
              <Textarea
                {...props}
                rows={4}
                maxLength={MESSAGE_LIMIT}
                placeholder="Write a message…"
                value={values.text}
                onChange={(event) => set({ text: event.target.value })}
              />
            )}
          </Field>
          {values.kind === "group" && (
            <Checkbox
              checked={values.admins_only}
              onChange={(event) => set({ admins_only: event.target.checked })}
              label="Only admins can post (announcement-style group)"
            />
          )}
        </form>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          form="new-message-form"
          loading={start.isPending}
          loadingText="Starting…"
        >
          {values.kind === "group" ? (
            <>
              <Check aria-hidden="true" /> Create group
            </>
          ) : (
            <>
              <Send aria-hidden="true" /> Send
            </>
          )}
        </Button>
      </DialogFooter>
    </>
  );
}

/** New message or group chat (07/05). Group chats are started by staff (the API's rule). */
export function NewMessageDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="New message" size="lg">
        {open && <NewMessageForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
