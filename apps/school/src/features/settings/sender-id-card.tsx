"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { useConfirm } from "@repo/ui/confirm";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { BadgeCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { dayMonth } from "@/lib/format";

import { Card, Facts } from "./integration-card";
import { SENDER_BADGES, SENDER_MAX, senderProblem, senderState, tidySender } from "./sender-id";
import {
  useAskSenderId,
  useSenderId,
  useStopSenderId,
  useWithdrawSenderId,
  type SenderIdOverview,
} from "./sender-id-api";
import { isAdminRole } from "./users";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const day = (iso: string | null) => (iso ? dayMonth(new Date(iso)) : "");

function PhonePreview({ sender }: { sender: string }) {
  return (
    <figure
      aria-label={`How it looks on a phone: from ${sender}`}
      className="flex max-w-sm flex-col gap-2 rounded-2xl bg-surface-sunken p-4"
    >
      <figcaption className="flex items-center gap-2 font-sans">
        <span
          aria-hidden="true"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-caption font-bold text-brand-foreground"
        >
          {sender.slice(0, 1).toUpperCase() || "?"}
        </span>
        <span className="truncate text-body-sm font-bold text-ink">{sender || "…"}</span>
      </figcaption>
      <p className="w-fit max-w-full rounded-2xl rounded-tl-sm bg-surface-raised px-3 py-2 font-sans text-body-sm text-ink shadow-sm">
        Efua Mensah was marked absent this morning. Please call the office if you weren’t expecting
        this.
      </p>
    </figure>
  );
}

function AskForm({ data, onDone }: { data: SenderIdOverview; onDone: (notice: string) => void }) {
  const ask = useAskSenderId();
  const [name, setName] = useState(data.own ? "" : data.suggestion);
  const [purpose, setPurpose] = useState("");
  const [touched, setTouched] = useState(false);
  const local = touched ? senderProblem(name) : null;
  const server = ask.error instanceof ApiError ? ask.error.fieldErrors?.name?.[0] : undefined;
  const nameError = local ?? server;
  const length = tidySender(name).length;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (senderProblem(name)) return;
    ask.mutate(
      { name: tidySender(name), purpose: purpose.trim() },
      {
        onSuccess: (overview) =>
          onDone(
            `You asked for ${overview.request?.name ?? tidySender(name)}. We’ll let you know ` +
              "here and by email once it’s approved.",
          ),
      },
    );
  }

  return (
    <>
      <form
        id="sender-id-form"
        onSubmit={submit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <DialogBody>
          {ask.isError && !server && (
            <Alert tone="danger" role="alert">
              {message(ask.error)}
            </Alert>
          )}
          <Field
            id="sender-id-name"
            label="Sender ID"
            required
            error={nameError ?? undefined}
            hint={
              <>
                Up to {SENDER_MAX} letters, numbers and spaces ({length}/{SENDER_MAX}). Capitals
                read best on phones. It should name your school, like the one suggested.
              </>
            }
          >
            {(control) => (
              <Input
                {...control}
                value={name}
                maxLength={SENDER_MAX + 4}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="e.g. AKWAABA SCH"
                onChange={(event) => {
                  setName(event.target.value);
                  if (ask.isError) ask.reset();
                }}
                onBlur={() => setTouched(true)}
              />
            )}
          </Field>
          <Field
            id="sender-id-purpose"
            label="What will the school send?"
            optional
            hint="The networks ask. For example: fees reminders, absence alerts and announcements."
          >
            {(control) => (
              <Textarea
                {...control}
                rows={2}
                maxLength={300}
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
              />
            )}
          </Field>
          <PhonePreview sender={tidySender(name)} />
          <p className="font-sans text-caption text-muted">
            KenteEdu registers the name with the SMS networks. That usually takes a few working
            days. Until it’s approved, your texts keep going out as {data.in_use}.
          </p>
        </DialogBody>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="sender-id-form" loading={ask.isPending} loadingText="Sending…">
          Ask for approval
        </Button>
      </DialogFooter>
    </>
  );
}

function Body({ data, onNotice }: { data: SenderIdOverview; onNotice: (text: string) => void }) {
  const { account, can } = useSession();
  const confirm = useConfirm();
  const withdraw = useWithdrawSenderId();
  const stop = useStopSenderId();
  const [asking, setAsking] = useState(false);
  const [opened, setOpened] = useState(0);
  const canChange = can("settings", "edit") && isAdminRole(account.role.key);
  const state = senderState(data);
  const badge = SENDER_BADGES[state];
  const { own, request, declined } = data;
  const failure = withdraw.error ?? stop.error;

  async function onWithdraw() {
    if (!request) return;
    const sure = await confirm({
      title: `Withdraw ${request.name}?`,
      description: "KenteEdu stops registering it. You can ask for a name again any time.",
      confirmLabel: "Withdraw request",
    });
    if (sure) withdraw.mutate(undefined, { onSuccess: () => onNotice("Request withdrawn.") });
  }

  async function onStop() {
    if (!own) return;
    const sure = await confirm({
      title: `Stop sending as ${own.name}?`,
      description: `Texts go out as ${data.platform_sender} straight away. To use your own name again, you’d ask for approval again.`,
      confirmLabel: `Use ${data.platform_sender}`,
    });
    if (sure) {
      stop.mutate(undefined, {
        onSuccess: () => onNotice(`Texts now go out as ${data.platform_sender}.`),
      });
    }
  }

  return (
    <Card
      className="lg:col-span-2"
      icon={<BadgeCheck aria-hidden="true" className="size-5" />}
      title="SMS sender ID"
      provider="Arkesel, approved by the mobile networks"
      status={<Badge tone={badge.tone}>{badge.label}</Badge>}
      actions={
        canChange ? (
          <>
            {!request && (
              <Button
                variant={own ? "outline" : "primary"}
                onClick={() => {
                  setOpened((n) => n + 1);
                  setAsking(true);
                }}
              >
                {own ? "Change sender ID" : "Use your school’s name"}
              </Button>
            )}
            {request && (
              <Button
                variant="outline"
                onClick={() => void onWithdraw()}
                loading={withdraw.isPending}
              >
                Withdraw request
              </Button>
            )}
            {own && (
              <Button variant="ghost" onClick={() => void onStop()} loading={stop.isPending}>
                Use {data.platform_sender} instead
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
        <div className="flex flex-col gap-4">
          <p className="font-sans text-body-sm text-muted">
            The name parents and staff see on every text from the school: notices, absence alerts,
            fee receipts and sign-in codes.
          </p>
          <Facts
            rows={[
              ["Texts go out as", data.in_use || "Not set"],
              own
                ? ["Your own name", `${own.name} · approved ${day(own.decided_at)}`]
                : ["Your own name", "Not set up"],
            ]}
          />
          {failure && (
            <Alert tone="danger" role="alert">
              {message(failure)}
            </Alert>
          )}
          {own?.paused && (
            <Alert tone="warning" title={`${own.name} is paused`}>
              The SMS networks refused it on {day(own.paused_at)}, so texts are going out as{" "}
              {data.platform_sender} for now. Nothing was lost. KenteEdu has been told and will turn
              it back on once it’s sorted out.
            </Alert>
          )}
          {request && (
            <Alert tone="info" title={`${request.name} is waiting for approval`}>
              {request.asked_by ? `${request.asked_by} asked` : "Asked"} on {day(request.asked_at)}.
              New names usually take a few working days. Until then, texts go out as {data.in_use}.
            </Alert>
          )}
          {declined && (
            <Alert tone="warning" title={`${declined.name} wasn’t approved`}>
              {declined.note}
              {canChange ? " You can ask for a different name." : ""}
            </Alert>
          )}
          {!canChange && (
            <p className="font-sans text-caption text-muted">
              Only a School Admin can change the sender ID.
            </p>
          )}
        </div>
        <PhonePreview sender={data.in_use} />
      </div>

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent
          title={own ? "Change your sender ID" : "Use your school’s name on texts"}
          description="Parents see this name instead of a number, so they know the text is from you."
        >
          <AskForm
            key={opened}
            data={data}
            onDone={(text) => {
              onNotice(text);
              setAsking(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function SenderIdCard({ onNotice }: { onNotice: (text: string) => void }) {
  const sender = useSenderId();
  if (sender.isPending) return <Skeleton className="h-56 rounded-2xl lg:col-span-2" />;
  if (sender.isError) {
    return (
      <Alert tone="danger" role="alert" className="lg:col-span-2">
        We couldn’t load the SMS sender ID. {message(sender.error)}
      </Alert>
    );
  }
  return <Body data={sender.data} onNotice={onNotice} />;
}
