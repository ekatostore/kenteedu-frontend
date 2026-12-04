"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { PasswordInput } from "@repo/ui/password-input";
import { Skeleton } from "@repo/ui/skeleton";
import { useState, type FormEvent, type ReactNode } from "react";

import { PasswordChecklist } from "@/features/auth/auth-parts";
import {
  checkPassword,
  confirmProblem,
  passwordProblem,
  strength,
} from "@/features/auth/password-rules";
import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { ago } from "@/lib/format";

import { useChangePassword, useDevices, useSignOutDevice, useSignOutOthers } from "./api";
import { changedText } from "./profile-form";
import { AuthenticatorDialog, DisableDialog, SmsDialog } from "./two-step-dialogs";

/** 09/10's section card: what it's for on the left, the controls on the right. */
export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 rounded-2xl border border-line bg-surface-raised p-6 sm:p-8 lg:grid-cols-[18rem_1fr]"
    >
      <div className="font-sans">
        <h2 id={id} className="text-display-md text-ink">
          {title}
        </h2>
        <div className="mt-1 text-body-sm text-muted">{description}</div>
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

export function PasswordCard() {
  const { account } = useSession();
  const change = useChangePassword();
  const [now] = useState(() => new Date());
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = {
      current_password: current ? undefined : "Enter your current password.",
      new_password: passwordProblem(next) ?? undefined,
      confirm_password: confirmProblem(next, confirm) ?? undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    change.mutate(
      { current_password: current, new_password: next, confirm_password: confirm },
      {
        onSuccess: () => {
          setCurrent("");
          setNext("");
          setConfirm("");
        },
        onError: (failure) => {
          if (failure instanceof ApiError) {
            setErrors({
              current_password: failure.fieldErrors.current_password?.[0],
              new_password: failure.fieldErrors.new_password?.[0],
              confirm_password: failure.fieldErrors.confirm_password?.[0],
            });
          }
        },
      },
    );
  }

  const fieldErrors = Object.values(errors).some(Boolean);
  return (
    <Section
      id="password-heading"
      title="Password"
      description={changedText(account.password_changed_at, now)}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div role="status" className={change.isSuccess ? "" : "sr-only"}>
          {change.isSuccess && (
            <Alert tone="success">Password updated. Your other devices have been signed out.</Alert>
          )}
        </div>
        {change.isError && !fieldErrors && (
          <Alert tone="danger" role="alert">
            {change.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Current password" required error={errors.current_password}>
            {(control) => (
              <PasswordInput
                {...control}
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
              />
            )}
          </Field>
          <Field label="New password" required error={errors.new_password}>
            {(control) => (
              <PasswordInput
                {...control}
                aria-describedby={[control["aria-describedby"], "profile-rules"]
                  .filter(Boolean)
                  .join(" ")}
                autoComplete="new-password"
                placeholder="At least 10 characters"
                value={next}
                onChange={(event) => setNext(event.target.value)}
              />
            )}
          </Field>
          <Field label="Confirm new password" required error={errors.confirm_password}>
            {(control) => (
              <PasswordInput
                {...control}
                autoComplete="new-password"
                placeholder="Type it again"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            )}
          </Field>
        </div>
        {next && (
          <PasswordChecklist
            id="profile-rules"
            rules={checkPassword(next)}
            strength={strength(next)}
          />
        )}
        <Button
          type="submit"
          variant="brand"
          className="self-start"
          loading={change.isPending}
          loadingText="Updating…"
        >
          Update password
        </Button>
      </form>
    </Section>
  );
}

export function TwoStepCard() {
  const { account } = useSession();
  const state = account.two_step;
  const [dialog, setDialog] = useState<"sms" | "authenticator" | "disable" | null>(null);
  const close = (open: boolean) => {
    if (!open) setDialog(null);
  };
  const hasPhone = Boolean(account.phone);

  const status = state.enabled
    ? state.method === "totp"
      ? "Authenticator app"
      : `SMS code to ${state.sms_to ?? "your phone"}`
    : "Off";

  return (
    <Section
      id="two-step-heading"
      title="Two-step verification"
      description="Protects your account if your password is stolen."
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="font-sans">
          <p className="text-body font-bold text-ink">{status}</p>
          {state.required_reason && (
            <p className="text-body-sm text-muted">{state.required_reason}</p>
          )}
        </div>
        <Badge tone={state.enabled ? "success" : state.required ? "danger" : "neutral"}>
          {state.enabled ? "On" : state.required ? "Required" : "Off"}
        </Badge>
      </div>
      {!hasPhone && (!state.enabled || state.method === "sms") && (
        <Alert tone="warning">Add a phone number on the Profile tab to get codes by SMS.</Alert>
      )}
      <div className="flex flex-wrap gap-3">
        {(!state.enabled || state.method === "totp") && hasPhone && (
          <Button variant={state.enabled ? "outline" : "brand"} onClick={() => setDialog("sms")}>
            {state.enabled ? "Use SMS codes instead" : "Turn on with SMS"}
          </Button>
        )}
        {(!state.enabled || state.method === "sms") && (
          <Button variant="outline" onClick={() => setDialog("authenticator")}>
            {state.enabled ? "Set up an authenticator app instead" : "Use an authenticator app"}
          </Button>
        )}
        {state.enabled && !state.required && (
          <Button variant="ghost" className="text-danger" onClick={() => setDialog("disable")}>
            Turn off
          </Button>
        )}
      </div>
      <SmsDialog open={dialog === "sms"} onOpenChange={close} />
      <AuthenticatorDialog open={dialog === "authenticator"} onOpenChange={close} />
      <DisableDialog open={dialog === "disable"} onOpenChange={close} />
    </Section>
  );
}

export function DevicesCard() {
  const devices = useDevices();
  const signOut = useSignOutDevice();
  const others = useSignOutOthers();
  const [now] = useState(() => new Date());
  const hasOthers = devices.data?.some((device) => !device.this_device) ?? false;

  return (
    <Section
      id="devices-heading"
      title="Signed-in devices"
      description="Sign out anywhere you don’t recognise."
    >
      {devices.isPending && <Skeleton className="h-32 rounded-lg" />}
      {devices.isError && (
        <Alert tone="danger" role="alert">
          {devices.error.message}
        </Alert>
      )}
      {(signOut.isError || others.isError) && (
        <Alert tone="danger" role="alert">
          {(signOut.error ?? others.error)?.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div role="status" className={others.isSuccess ? "" : "sr-only"}>
        {others.isSuccess && (
          <Alert tone="success">
            {others.data.signed_out === 0
              ? "No other devices were signed in."
              : `Signed out of ${others.data.signed_out} other device${others.data.signed_out === 1 ? "" : "s"}.`}
          </Alert>
        )}
      </div>
      {devices.data && (
        <ul className="flex flex-col divide-y divide-line font-sans">
          {devices.data.map((device) => (
            <li
              key={device.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-body-sm font-bold text-ink">{device.label}</p>
                <p className="text-caption text-muted">
                  {[device.ip_address, ago(device.last_seen_at, now)].filter(Boolean).join(" · ")}
                </p>
              </div>
              {device.this_device ? (
                <Badge tone="success">This device</Badge>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-success"
                  loading={signOut.isPending && signOut.variables === device.id}
                  loadingText="Signing out…"
                  onClick={() => signOut.mutate(device.id)}
                >
                  Sign out
                  <span className="sr-only">{` ${device.label}`}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {hasOthers && (
        <Button
          variant="outline"
          className="self-start text-danger"
          loading={others.isPending}
          loadingText="Signing out…"
          onClick={() => others.mutate()}
        >
          Sign out of all other devices
        </Button>
      )}
    </Section>
  );
}
