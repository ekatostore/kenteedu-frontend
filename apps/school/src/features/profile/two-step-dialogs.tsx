"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { PasswordInput } from "@repo/ui/password-input";
import { Spinner } from "@repo/ui/spinner";
import { toDataURL } from "qrcode";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { CodeField } from "@/features/auth/auth-parts";
import { cleanCode, codeProblem } from "@/features/auth/password-rules";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useConfirmAuthenticator,
  useConfirmSms,
  useDisableTwoStep,
  useStartAuthenticator,
  useStartSms,
  type AuthenticatorSetup,
} from "./api";

// --- SMS ---------------------------------------------------------------------------------------

function SmsForm({ onDone }: { onDone: () => void }) {
  const start = useStartSms();
  const confirm = useConfirmSms();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();

  const started = useRef(false);
  useEffect(() => {
    // Send once when the dialog opens (not twice in development's strict mode).
    if (started.current) return;
    started.current = true;
    start.mutate();
  }, [start]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = codeProblem(code) ?? undefined;
    setError(found);
    if (found) return;
    confirm.mutate(cleanCode(code), { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {start.isPending && (
          <p role="status" className="flex items-center gap-2 font-sans text-body-sm text-muted">
            <Spinner /> Sending a code…
          </p>
        )}
        {start.isSuccess && (
          <p role="status" className="font-sans text-body-sm text-ink">
            We sent a 6-digit code to {start.data.sent_to}. Enter it to turn on two-step.
          </p>
        )}
        {(start.isError || confirm.isError) && (
          <Alert tone="danger" role="alert">
            {(start.error ?? confirm.error)?.message || FALLBACK_ERROR}
          </Alert>
        )}
        <CodeField value={code} onChange={setCode} error={error} />
        {start.isError && (
          <Button variant="outline" size="sm" className="self-start" onClick={() => start.mutate()}>
            Send the code again
          </Button>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={confirm.isPending} loadingText="Checking…">
          Turn on
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SmsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title="Two-step by SMS"
        description="When you sign in on a new device, we’ll text a code to your phone."
      >
        {open && <SmsForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

// --- authenticator app -------------------------------------------------------------------------

function useQr(setup: AuthenticatorSetup | undefined) {
  const [qr, setQr] = useState<{ uri: string; image: string } | null>(null);
  useEffect(() => {
    if (!setup) return;
    let live = true;
    void toDataURL(setup.otpauth_uri, { margin: 1, width: 192 }).then((image) => {
      if (live) setQr({ uri: setup.otpauth_uri, image });
    });
    return () => {
      live = false;
    };
  }, [setup]);
  return qr && setup && qr.uri === setup.otpauth_uri ? qr.image : null;
}

/** Groups of four, so the key can be read out or typed: "JBSW Y3DP EHPK 3PXP". */
export function spacedSecret(secret: string): string {
  return secret.replace(/(.{4})(?=.)/g, "$1 ");
}

function AuthenticatorForm({ onDone }: { onDone: () => void }) {
  const start = useStartAuthenticator();
  const confirm = useConfirmAuthenticator();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const qr = useQr(start.data);

  const started = useRef(false);
  useEffect(() => {
    // A new secret once, when the dialog opens.
    if (started.current) return;
    started.current = true;
    start.mutate();
  }, [start]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = codeProblem(code) ?? undefined;
    setError(found);
    if (found) return;
    confirm.mutate(cleanCode(code), {
      onSuccess: onDone,
      onError: (failure) => {
        if (failure instanceof ApiError && failure.code === "setup_expired") start.mutate();
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {(start.isError || confirm.isError) && (
          <Alert tone="danger" role="alert">
            {(start.error ?? confirm.error)?.message || FALLBACK_ERROR}
          </Alert>
        )}
        <ol className="flex list-decimal flex-col gap-2 pl-5 font-sans text-body-sm text-ink">
          <li>Open an authenticator app (Google Authenticator, Microsoft Authenticator…).</li>
          <li>Scan this code, or type the key below.</li>
          <li>Enter the 6-digit code the app shows.</li>
        </ol>
        <div className="flex flex-col items-center gap-3 rounded-xl bg-surface-sunken p-4">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element -- a data: URL drawn here
            <img
              src={qr}
              alt="QR code for your authenticator app"
              className="size-48 rounded-lg bg-white"
            />
          ) : (
            <span role="status" className="flex size-48 items-center justify-center">
              <Spinner />
              <span className="sr-only">Preparing the code…</span>
            </span>
          )}
          {start.data && (
            <p className="text-center font-sans text-caption text-ink-soft">
              Key:{" "}
              <span className="font-mono text-body-sm text-ink">
                {spacedSecret(start.data.secret)}
              </span>
            </p>
          )}
        </div>
        <CodeField value={code} onChange={setCode} error={error} />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          type="submit"
          loading={confirm.isPending}
          loadingText="Checking…"
          disabled={!start.data}
        >
          Use this app
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AuthenticatorDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="md"
        title="Set up an authenticator app"
        description="Codes come from an app on your phone, so they work without network or SMS."
      >
        {open && <AuthenticatorForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

// --- turn off ----------------------------------------------------------------------------------

function DisableForm({ onDone }: { onDone: () => void }) {
  const disable = useDisableTwoStep();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(password ? undefined : "Enter your current password.");
    if (!password) return;
    disable.mutate(password, { onSuccess: onDone });
  }

  const fieldError =
    error ??
    (disable.error instanceof ApiError
      ? disable.error.fieldErrors.current_password?.[0]
      : undefined);
  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody>
        {disable.isError && !fieldError && (
          <Alert tone="danger" role="alert">
            {disable.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Field label="Current password" required error={fieldError}>
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Keep it on</Button>
        </DialogClose>
        <Button
          type="submit"
          variant="danger"
          loading={disable.isPending}
          loadingText="Turning off…"
        >
          Turn off two-step
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DisableDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title="Turn off two-step verification?"
        description="Anyone who learns your password could then sign in as you."
      >
        {open && <DisableForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
