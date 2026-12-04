"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Textarea } from "@repo/ui/textarea";
import { LifeBuoy } from "lucide-react";
import { useState } from "react";

import { SettingsFrame, TabError, TabLoading } from "@/features/settings/settings-shell";
import { FALLBACK_ERROR } from "@/lib/api";
import { stamp } from "@/lib/format";

import { useSupportAccess, useSupportAnswer, type SupportSession } from "./api";
import { historyLine, untilLine } from "./support";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

function Person({ session }: { session: SupportSession }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 font-sans">
      <p className="text-body font-bold text-ink">{session.staff_name}</p>
      <p className="text-body-sm text-ink-soft">{session.reason}</p>
      {session.requested_at && (
        <p className="text-caption text-muted">{`Asked ${stamp(session.requested_at)}`}</p>
      )}
    </div>
  );
}

function Waiting({ session, canAnswer }: { session: SupportSession; canAnswer: boolean }) {
  const answer = useSupportAnswer();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  return (
    <li className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line p-4">
      <Person session={session} />
      {canAnswer ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setDeclining(true)}>
            Decline
          </Button>
          <Button
            loading={answer.isPending}
            loadingText="Approving…"
            onClick={() => answer.mutate({ id: session.id, action: "approve" })}
          >
            Approve for 1 hour
          </Button>
        </div>
      ) : (
        <Badge tone="warning">Waiting for a School Admin</Badge>
      )}
      {answer.isError && (
        <Alert tone="danger" role="alert" className="w-full">
          {answer.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <Dialog open={declining} onOpenChange={(open) => !answer.isPending && setDeclining(open)}>
        <DialogContent
          title="Decline this request?"
          description={`${session.staff_name} won’t be able to see the school. They see your note.`}
        >
          <DialogBody>
            <Field id={`decline-${session.id}`} label="Note" optional>
              {(props) => (
                <Textarea
                  {...props}
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={answer.isPending}
              onClick={() =>
                answer.mutate(
                  { id: session.id, action: "decline", note: note.trim() },
                  { onSuccess: () => setDeclining(false) },
                )
              }
            >
              Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function Open({ session, canAnswer }: { session: SupportSession; canAnswer: boolean }) {
  const answer = useSupportAnswer();
  const inNow = session.status === "active";
  return (
    <li className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-success-soft p-4">
      <div className="flex flex-col gap-2">
        <Person session={session} />
        <p className="font-sans text-body-sm text-ink">
          <Badge tone={inNow ? "success" : "info"}>{inNow ? "Viewing now" : "Approved"}</Badge>{" "}
          {`View only, ${untilLine(session.expires_at)}`}
          {session.approved_by ? ` · approved by ${session.approved_by}` : ""}
        </p>
      </div>
      {canAnswer && (
        <Button
          variant="outline"
          loading={answer.isPending}
          loadingText="Ending…"
          onClick={() => answer.mutate({ id: session.id, action: "end" })}
        >
          End now
        </Button>
      )}
      {answer.isError && (
        <Alert tone="danger" role="alert" className="w-full">
          {answer.error.message || FALLBACK_ERROR}
        </Alert>
      )}
    </li>
  );
}

function Access() {
  const access = useSupportAccess();
  if (access.isPending) return <TabLoading />;
  if (access.isError) {
    return (
      <TabError message={access.error.message || FALLBACK_ERROR} onRetry={() => access.refetch()} />
    );
  }
  const { can_answer: canAnswer, waiting, open, history } = access.data;
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="support-about" className={`${card} flex items-start gap-4`}>
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"
        >
          <LifeBuoy className="size-5" />
        </span>
        <div className="flex flex-col gap-1 font-sans">
          <h2 id="support-about" className="text-body font-bold text-ink">
            How KenteEdu support sees your school
          </h2>
          <p className="text-body-sm text-ink-soft">
            When you call KenteEdu for help, support can ask to look at the school with you. A
            School Admin approves it here, for one hour. Support sees what a School Admin sees but
            can’t change or send anything or export lists, and every visit is in the audit log. End
            it any time.
          </p>
        </div>
      </section>

      <section aria-labelledby="support-waiting" className={card}>
        <h2 id="support-waiting" className="font-display text-title text-ink">
          Waiting for an answer
        </h2>
        {waiting.length === 0 ? (
          <p className="mt-3 font-sans text-body-sm text-muted">No requests.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {waiting.map((session) => (
              <Waiting key={session.id} session={session} canAnswer={canAnswer} />
            ))}
          </ul>
        )}
      </section>

      {open.length > 0 && (
        <section aria-labelledby="support-open" className={card}>
          <h2 id="support-open" className="font-display text-title text-ink">
            Allowed now
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {open.map((session) => (
              <Open key={session.id} session={session} canAnswer={canAnswer} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="support-history" className={card}>
        <h2 id="support-history" className="font-display text-title text-ink">
          Earlier
        </h2>
        {history.length === 0 ? (
          <p className="mt-3 font-sans text-body-sm text-muted">No visits yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {history.map((session) => (
              <li key={session.id} className="flex flex-wrap justify-between gap-2 py-3 font-sans">
                <span className="text-body-sm text-ink">
                  <strong>{session.staff_name}</strong> · {session.reason}
                </span>
                <span className="text-caption text-muted">
                  {`${historyLine(session)} · ${stamp(session.requested_at)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Settings → Support access: approve KenteEdu support's requests, end visits, history. */
export function SupportAccessPage() {
  return (
    <SettingsFrame tab="support-access">
      <Access />
    </SettingsFrame>
  );
}
