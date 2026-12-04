"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { Textarea } from "@repo/ui/textarea";
import { ExternalLink, KeyRound, LifeBuoy, RefreshCw } from "lucide-react";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { bytes, longDate, parseDay, stamp } from "@/lib/format";
import { FALLBACK_ERROR } from "@/lib/forms";

import type { SchoolDetail } from "./api";
import {
  canOpen,
  currentSession,
  reasonProblem,
  REASON_MAX,
  smsLine,
  smsShare,
  stateLine,
  storageTotal,
  studentsLine,
} from "./support";
import {
  useAskSupport,
  useEndSupport,
  useExtend,
  useExtendOptions,
  useRecountUsage,
  useResetAdmin,
  useSchoolAdmins,
  useSupport,
  useSupportLink,
  useUsage,
  type SchoolAdmin,
} from "./support-api";

const SERVABLE = new Set(["trial", "active", "read_only"]);

function day(value: string): string {
  return longDate(parseDay(value)).replace(/^\w+ /, "");
}

// --- support sign-in --------------------------------------------------------------------------

export function SupportCard({ school }: { school: SchoolDetail }) {
  const support = useSupport(school.id);
  const ask = useAskSupport(school.id);
  const link = useSupportLink(school.id);
  const end = useEndSupport(school.id);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const servable = SERVABLE.has(school.status);
  const current = support.data ? currentSession(support.data.sessions) : null;

  function open(sessionId: string) {
    // Opened now, filled in when the link arrives: a tab opened after waiting gets blocked.
    const tab = window.open("", "_blank");
    link.mutate(sessionId, {
      onSuccess: ({ url }) => {
        if (tab) {
          tab.opener = null;
          tab.location.href = url;
        } else {
          window.location.assign(url);
        }
      },
      onError: () => tab?.close(),
    });
  }

  return (
    <Card aria-labelledby="support-heading">
      <CardHeader>
        <CardTitle id="support-heading">Support sign-in</CardTitle>
        <Badge tone="neutral">View only</Badge>
      </CardHeader>
      {support.isPending ? (
        <Skeleton className="h-24 rounded-lg" />
      ) : support.isError ? (
        <p className="font-sans text-body-sm text-danger">{support.error.message}</p>
      ) : (
        <div className="flex flex-col gap-4 font-sans">
          <p className="text-body-sm text-muted">
            {support.data.needs_approval
              ? "See the school as its admins do, without changing anything. A School Admin approves each time, for an hour."
              : "See the school as its admins do, without changing anything, for an hour. (Schools don’t approve: platform setting.)"}
          </p>
          {current ? (
            <div className="flex flex-col gap-3 rounded-lg bg-surface-subtle p-4">
              <p className="text-body-sm text-ink">
                <strong>{current.status_label}</strong> · {current.reason}
              </p>
              <p className="text-body-sm text-ink-soft">{stateLine(current)}</p>
              <div className="flex flex-wrap gap-2">
                {canOpen(current) && (
                  <Button
                    size="sm"
                    variant="brand"
                    loading={link.isPending}
                    onClick={() => open(current.id)}
                  >
                    <ExternalLink aria-hidden="true" /> Open the school
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  loading={end.isPending}
                  onClick={() => end.mutate(current.id)}
                >
                  {current.status === "requested" ? "Withdraw" : "End"}
                </Button>
              </div>
            </div>
          ) : support.data.may_request ? (
            <Button
              variant="outline"
              className="self-start"
              disabled={!servable}
              onClick={() => {
                setProblem(null);
                setAsking(true);
              }}
            >
              <LifeBuoy aria-hidden="true" /> Sign in as support
            </Button>
          ) : (
            <p className="text-body-sm text-muted">
              {support.data.super_admin_only
                ? "Only Platform Super Admins can sign in to schools (platform setting)."
                : "Your role can’t sign in to schools."}
            </p>
          )}
          {(link.isError || end.isError) && (
            <Alert tone="danger" role="alert">
              {(link.error ?? end.error)?.message || FALLBACK_ERROR}
            </Alert>
          )}
          {support.data.sessions.filter((s) => s.id !== current?.id).length > 0 && (
            <details className="text-body-sm">
              <summary className="cursor-pointer font-semibold text-ink">Earlier sign-ins</summary>
              <ul className="mt-2 flex flex-col gap-2">
                {support.data.sessions
                  .filter((s) => s.id !== current?.id)
                  .map((session) => (
                    <li key={session.id} className="text-ink-soft">
                      <strong className="text-ink">{session.staff_name}</strong>
                      {` · ${session.reason} · ${stamp(session.requested_at)} · ${stateLine(session)}`}
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </div>
      )}

      <Dialog open={asking} onOpenChange={(next) => !ask.isPending && setAsking(next)}>
        <DialogContent
          title={`Sign in to ${school.name} as support`}
          description={
            support.data?.needs_approval
              ? "The school’s admins get your request by email and in the app. Once one approves, you have an hour."
              : "You can open the school straight away, for an hour."
          }
        >
          <DialogBody>
            <Field
              id="support-reason"
              label="Why"
              hint="The school sees this. E.g. “Helping Mrs Owusu with Term 2 invoices (call 10:40)”."
              error={problem ?? (ask.error?.message || undefined)}
            >
              {(props) => (
                <Textarea
                  {...props}
                  rows={3}
                  maxLength={REASON_MAX}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              loading={ask.isPending}
              loadingText="Asking…"
              onClick={() => {
                const wrong = reasonProblem(reason);
                setProblem(wrong);
                if (wrong) return;
                ask.mutate(reason.trim(), {
                  onSuccess: () => {
                    setAsking(false);
                    setReason("");
                  },
                });
              }}
            >
              {support.data?.needs_approval ? "Ask the school" : "Continue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// --- admins and password resets ---------------------------------------------------------------

export function AdminsCard({ school }: { school: SchoolDetail }) {
  const { can } = useSession();
  const servable = SERVABLE.has(school.status);
  const admins = useSchoolAdmins(school.id, servable);
  const reset = useResetAdmin(school.id);
  const [confirming, setConfirming] = useState<SchoolAdmin | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const mayReset = can("schools.reset_admin_password");

  return (
    <Card aria-labelledby="admins-heading">
      <CardHeader>
        <CardTitle id="admins-heading">School admins</CardTitle>
      </CardHeader>
      {!servable ? (
        <p className="font-sans text-body-sm text-muted">
          The school’s records can’t be read in this state.
        </p>
      ) : admins.isPending ? (
        <Skeleton className="h-24 rounded-lg" />
      ) : admins.isError ? (
        <p className="font-sans text-body-sm text-danger">{admins.error.message}</p>
      ) : admins.data.admins.length === 0 ? (
        <p className="font-sans text-body-sm text-muted">No admins yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line font-sans">
          {admins.data.admins.map((admin) => (
            <li key={admin.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="text-body-sm font-bold text-ink">
                  {admin.full_name} <span className="font-normal text-muted">· {admin.role}</span>
                </span>
                <span className="text-caption text-muted">
                  {[admin.email, admin.phone].filter(Boolean).join(" · ") || "No contact details"}
                </span>
                <span className="text-caption text-muted">
                  {admin.status === "invited"
                    ? "Invited, not joined yet"
                    : admin.last_active_at
                      ? `Last active ${stamp(admin.last_active_at)}`
                      : "Not used the app yet"}
                  {admin.status === "active" && !admin.two_step ? " · 2-step off" : ""}
                </span>
              </div>
              {mayReset && admin.status === "active" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setDone(null);
                    reset.reset();
                    setConfirming(admin);
                  }}
                >
                  <KeyRound aria-hidden="true" /> Reset password
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {done && (
        <Alert tone="success" role="status" className="mt-3">
          {done}
        </Alert>
      )}

      <Dialog
        open={confirming !== null}
        onOpenChange={(open) => !open && !reset.isPending && setConfirming(null)}
      >
        <DialogContent
          title={`Send ${confirming?.full_name ?? "them"} a reset link?`}
          description="Only when they’ve asked (check it’s them on the phone). They get a link by email and SMS to set a new password, valid for an hour, and are signed out everywhere now. You never see the password."
        >
          <DialogBody>
            {reset.isError && (
              <Alert tone="danger" role="alert">
                {reset.error.message || FALLBACK_ERROR}
              </Alert>
            )}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              loading={reset.isPending}
              loadingText="Sending…"
              onClick={() =>
                confirming &&
                reset.mutate(confirming.id, {
                  onSuccess: ({ sent_by: sent }) => {
                    setDone(
                      `Reset link sent to ${confirming.full_name} by ${sent.join(" and ")}. They’ve been signed out.`,
                    );
                    setConfirming(null);
                  },
                })
              }
            >
              Send the link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// --- usage ----------------------------------------------------------------------------------

function Row({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="text-body-sm font-semibold text-ink">{value}</dd>
      {detail && <dd className="text-caption text-muted">{detail}</dd>}
    </div>
  );
}

export function UsageCard({ school }: { school: SchoolDetail }) {
  const servable = SERVABLE.has(school.status);
  const usage = useUsage(school.id, servable);
  const recount = useRecountUsage(school.id);
  const data = usage.data;
  return (
    <Card aria-labelledby="usage-heading">
      <CardHeader>
        <CardTitle id="usage-heading">Usage</CardTitle>
        {data?.available && (
          <Button
            size="sm"
            variant="ghost"
            loading={recount.isPending}
            onClick={() => recount.mutate()}
          >
            <RefreshCw aria-hidden="true" /> Count again
          </Button>
        )}
      </CardHeader>
      {!servable ? (
        <p className="font-sans text-body-sm text-muted">
          The school’s records can’t be read in this state.
        </p>
      ) : usage.isPending ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : usage.isError ? (
        <p className="font-sans text-body-sm text-danger">{usage.error.message}</p>
      ) : !data?.available || !data.storage || !data.accounts || !data.students ? (
        <p className="font-sans text-body-sm text-muted">Not available just now.</p>
      ) : (
        <div className="flex flex-col gap-5 font-sans">
          <div className="flex flex-col gap-2">
            <p className="flex justify-between text-body-sm">
              <span className="font-semibold text-ink">SMS this period</span>
              <span className="text-muted">
                {data.sms ? `${day(data.sms.since)} – ${day(data.sms.until)}` : ""}
              </span>
            </p>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-sunken">
              <div
                className={smsShare(data.sms) >= 0.9 ? "h-full bg-danger" : "h-full bg-accent"}
                style={{ width: `${Math.round(smsShare(data.sms) * 100)}%` }}
              />
            </div>
            <p className="text-body-sm text-ink-soft">{smsLine(data.sms)}</p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Row label="Students" value={studentsLine(data.students)} />
            <Row
              label="Staff sign-ins"
              value={`${data.accounts.staff.active} active · ${data.accounts.staff.invited} invited`}
              detail={`${data.accounts.staff.used_last_30_days} used the app in the last 30 days`}
            />
            <Row
              label="Parent sign-ins"
              value={`${data.accounts.parent.active} active · ${data.accounts.parent.invited} invited`}
              detail={`${data.accounts.parent.used_last_30_days} used the app in the last 30 days`}
            />
            <Row
              label="Student sign-ins"
              value={`${data.accounts.student.active} active`}
              detail={`${data.accounts.student.used_last_30_days} used the app in the last 30 days`}
            />
            <Row
              label="Files"
              value={`About ${bytes(storageTotal(data.storage))}`}
              detail={`${data.storage.documents.count} documents · ${data.storage.photos.count} photos · ${data.storage.newsletter_pictures.count} newsletter pictures · ${data.storage.attachments.count} attachments`}
            />
            <Row label="Database" value={bytes(data.storage.database_bytes)} />
          </dl>
          {data.checked_at && (
            <p className="text-caption text-muted">{`Counted ${stamp(data.checked_at)}`}</p>
          )}
        </div>
      )}
    </Card>
  );
}

// --- extend trial / grace -----------------------------------------------------------------------

export function ExtendDialog({
  school,
  open,
  onOpenChange,
}: {
  school: { id: string; name: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const options = useExtendOptions(school.id, open);
  const extend = useExtend(school.id);
  const [kind, setKind] = useState<"trial" | "grace" | null>(null);
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const data = options.data;
  const chosen = kind ?? (data?.trial.can ? "trial" : data?.grace.can ? "grace" : null);
  const max = data?.max_days ?? 30;
  const number = Number(days);
  const daysProblem =
    Number.isInteger(number) && number >= 1 && number <= max ? null : `Give 1 to ${max} days.`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (extend.isPending) return;
        if (!next) {
          setDone(null);
          extend.reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Extend trial or grace period"
        description={`More time for ${school.name}, up to ${max} days at a time. It goes in the invoice history and the audit log.`}
      >
        <DialogBody>
          {options.isPending ? (
            <Skeleton className="h-32 rounded-lg" />
          ) : options.isError ? (
            <Alert tone="danger" role="alert">
              {options.error.message}
            </Alert>
          ) : !data?.trial.can && !data?.grace.can ? (
            <p className="font-sans text-body-sm text-muted">
              Nothing to extend: the school isn’t on a trial and has nothing waiting to be paid.
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {done && (
                <Alert tone="success" role="status">
                  {done}
                </Alert>
              )}
              <FieldSet legend="What to extend">
                <div className="flex flex-col gap-2 font-sans text-body-sm text-ink">
                  {data.trial.can && (
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="extend-kind"
                        className="size-5 accent-success"
                        checked={chosen === "trial"}
                        onChange={() => setKind("trial")}
                      />
                      {`The trial (ends ${data.trial.ends_on ? day(data.trial.ends_on) : "—"})`}
                    </label>
                  )}
                  {data.grace.can && (
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="extend-kind"
                        className="size-5 accent-success"
                        checked={chosen === "grace"}
                        onChange={() => setKind("grace")}
                      />
                      {`The grace period: ${data.grace.invoices
                        .map(
                          (i) =>
                            `${i.number} (pay by ${day(i.grace_ends_on)}${i.overdue ? ", overdue" : ""})`,
                        )
                        .join(", ")}`}
                    </label>
                  )}
                </div>
              </FieldSet>
              {chosen === "grace" && data.grace.held && (
                <p className="rounded-lg bg-info-soft px-4 py-3 font-sans text-body-sm text-info-ink">
                  The school is {data.grace.held === "lock" ? "locked" : "read-only"} for an unpaid
                  invoice. Extending gives it full access back straight away.
                </p>
              )}
              <Field id="extend-days" label="Days" required error={daysProblem ?? undefined}>
                {(props) => (
                  <Input
                    {...props}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={max}
                    className="max-w-32"
                    value={days}
                    onChange={(event) => setDays(event.target.value)}
                  />
                )}
              </Field>
              <Field
                id="extend-reason"
                label="Why"
                required
                hint="E.g. “Board meets on the 12th to approve payment”."
                error={extend.error?.message || undefined}
              >
                {(props) => (
                  <Textarea
                    {...props}
                    rows={2}
                    maxLength={200}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                )}
              </Field>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Close</Button>
          </DialogClose>
          {chosen && (
            <Button
              loading={extend.isPending}
              loadingText="Extending…"
              disabled={daysProblem !== null || reason.trim().length < 3}
              onClick={() =>
                extend.mutate(
                  { kind: chosen, days: number, reason: reason.trim() },
                  {
                    onSuccess: (next) => {
                      setReason("");
                      setDone(
                        chosen === "trial"
                          ? `The trial now ends ${next.trial.ends_on ? day(next.trial.ends_on) : ""}.`
                          : `Extended by ${number} days.${data?.grace.held ? " Full access is back." : ""}`,
                      );
                    },
                  },
                )
              }
            >
              {`Extend by ${Number.isInteger(number) ? number : "…"} days`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
