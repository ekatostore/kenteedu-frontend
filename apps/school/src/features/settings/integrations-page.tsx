"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { CreditCard, KeyRound, Mail, MessageSquare, Send } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { count, longDate } from "@/lib/format";

import { useIntegrations, useTestSms, type Integrations } from "./extras-api";
import { creditsLine, creditsUsedPercent } from "./extras";
import { OnlinePaymentsBadge, OnlinePaymentsBody } from "./online-payments-card";
import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const fieldError = (failure: unknown, name: string) =>
  failure instanceof ApiError ? failure.fieldErrors?.[name]?.[0] : undefined;

function Card({
  icon,
  title,
  provider,
  status,
  children,
  actions,
}: {
  icon: ReactNode;
  title: string;
  provider: string;
  status: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-title text-ink">{title}</h2>
          <p className="font-sans text-body-sm text-muted">{`Through ${provider}`}</p>
        </div>
        {status}
      </div>
      {children}
      {actions && <div className="mt-auto flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 font-sans text-body-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-label text-muted">{label}</dt>
          <dd className="font-semibold break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Live({ on, offLabel = "Test mode" }: { on: boolean; offLabel?: string }) {
  return <Badge tone={on ? "success" : "warning"}>{on ? "Connected" : offLabel}</Badge>;
}

function TestSmsForm({ phone, onDone }: { phone: string; onDone: (text: string) => void }) {
  const send = useTestSms();
  const [number, setNumber] = useState(phone);
  return (
    <>
      <form
        id="test-sms-form"
        onSubmit={(event) => {
          event.preventDefault();
          send.mutate(number.trim(), {
            onSuccess: (sent) => onDone(`A test SMS is on its way to ${sent.sent_to}.`),
          });
        }}
      >
        <DialogBody>
          {send.isError && !fieldError(send.error, "phone") && (
            <Alert tone="danger" role="alert">
              {message(send.error)}
            </Alert>
          )}
          <Field
            id="test-sms-phone"
            label="Send it to"
            hint={
              phone
                ? "Your phone number, or another Ghana mobile number."
                : "A Ghana mobile number."
            }
            error={fieldError(send.error, "phone")}
          >
            {(props) => (
              <Input
                {...props}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="024 123 4567"
                value={number}
                onChange={(event) => {
                  setNumber(event.target.value);
                  if (send.isError) send.reset();
                }}
              />
            )}
          </Field>
        </DialogBody>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="test-sms-form" loading={send.isPending} loadingText="Sending…">
          Send test SMS
        </Button>
      </DialogFooter>
    </>
  );
}

function Cards({ data, onNotice }: { data: Integrations; onNotice: (text: string) => void }) {
  const { can } = useSession();
  const [testing, setTesting] = useState(false);
  const [opened, setOpened] = useState(0);
  const { sms, email, payments, sign_in: signIn } = data;
  const used = creditsUsedPercent(sms.credits);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card
        icon={<MessageSquare aria-hidden="true" className="size-5" />}
        title="SMS sender"
        provider={sms.provider}
        status={<Live on={sms.connected} />}
        actions={
          <>
            {can("settings", "edit") && (
              <Button
                variant="outline"
                onClick={() => {
                  setOpened((n) => n + 1);
                  setTesting(true);
                }}
              >
                <Send aria-hidden="true" /> Send test SMS
              </Button>
            )}
            <Button variant="ghost" asChild>
              <Link href="/settings/subscription">Buy more credits</Link>
            </Button>
          </>
        }
      >
        <Facts
          rows={[
            ["Sender ID", sms.sender_id || "Not set"],
            ["Sent this month", `${count(sms.sent_this_month)} SMS`],
            ["Credits this period", creditsLine(sms.credits, count)],
            [
              "Period",
              sms.credits ? `${longDate(sms.credits.since)} – ${longDate(sms.credits.until)}` : "—",
            ],
          ]}
        />
        {sms.credits && (
          <div
            role="meter"
            aria-label="SMS credits used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={used}
            className="h-2 overflow-hidden rounded-full bg-surface-sunken"
          >
            <div
              className={used >= 90 ? "h-full bg-danger" : "h-full bg-success"}
              style={{ width: `${used}%` }}
            />
          </div>
        )}
        {!sms.connected && (
          <p className="font-sans text-caption text-muted">
            The server isn’t sending real SMS yet, so messages only reach its log.
          </p>
        )}
      </Card>

      <Card
        icon={<Mail aria-hidden="true" className="size-5" />}
        title="Email"
        provider={email.provider}
        status={<Live on={email.connected} />}
      >
        <Facts
          rows={[
            ["From name", email.from_name || "—"],
            ["From address", email.from_address || "—"],
            ["Replies go to", email.reply_to || "Not set"],
          ]}
        />
        <p className="font-sans text-caption text-muted">
          Emails go out from KenteEdu’s own checked address, so there are no DNS records for you to
          add.
        </p>
        {!email.reply_to && (
          <Alert tone="warning">
            Add the school’s email address in General, so parents’ replies reach the office.
            {can("settings", "edit") && (
              <>
                {" "}
                <Link href="/settings/general" className="font-bold underline">
                  Open General
                </Link>
              </>
            )}
          </Alert>
        )}
      </Card>

      <Card
        icon={<CreditCard aria-hidden="true" className="size-5" />}
        title="Mobile Money & cards"
        provider={payments.provider}
        status={<OnlinePaymentsBadge payments={payments} />}
      >
        <OnlinePaymentsBody payments={payments} onNotice={onNotice} />
      </Card>

      <Card
        icon={<KeyRound aria-hidden="true" className="size-5" />}
        title="Sign in with Google or Microsoft"
        provider="Google Workspace, Microsoft 365"
        status={<Badge tone="neutral">Not available yet</Badge>}
      >
        <ul className="flex flex-col gap-2 font-sans text-body-sm">
          {signIn.map((option) => (
            <li key={option.key} className="flex items-center justify-between gap-3">
              <span className="text-ink">{option.name}</span>
              <Badge tone={option.available ? "success" : "neutral"}>
                {option.available ? "Available" : "Not connected"}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="font-sans text-caption text-muted">
          Everyone signs in with their email or phone number and password for now.
        </p>
      </Card>

      <Dialog open={testing} onOpenChange={setTesting}>
        <DialogContent
          title="Send a test SMS"
          description={`It comes from ${sms.sender_id || "the school’s sender ID"} and counts as one SMS.`}
        >
          <TestSmsForm
            key={opened}
            phone={sms.test_phone}
            onDone={(text) => {
              onNotice(text);
              setTesting(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Status() {
  const integrations = useIntegrations();
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <SettingsFrame tab="integrations">
      <div className="flex flex-col gap-6">
        <div role="status" className={notice ? "" : "sr-only"}>
          {notice && <Alert tone="success">{notice}</Alert>}
        </div>
        {integrations.isPending ? (
          <TabLoading />
        ) : integrations.isError ? (
          <TabError
            message={message(integrations.error)}
            onRetry={() => void integrations.refetch()}
          />
        ) : (
          <Cards data={integrations.data} onNotice={setNotice} />
        )}
      </div>
    </SettingsFrame>
  );
}

/** Settings → Integrations (09/12): how the school's SMS, email and payments go out. */
export function IntegrationsPage() {
  const { can } = useSession();
  if (!can("settings")) {
    return (
      <SettingsFrame tab="integrations">
        <span />
      </SettingsFrame>
    );
  }
  return <Status />;
}
