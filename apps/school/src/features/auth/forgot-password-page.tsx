"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";
import { isGhanaPhone } from "@/lib/phone";

import { requestReset, verifyResetCode, type ResetSent } from "./api";
import { CodeField, useCountdown } from "./auth-parts";
import { AuthHeading, AuthShell, BackToSignIn } from "./auth-shell";
import { cleanCode, codeProblem, countdownText } from "./password-rules";

type Channel = "email" | "sms";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message || FALLBACK_ERROR : FALLBACK_ERROR;
}

/** What's wrong with the email-or-phone box for the chosen way of sending, or null. */
export function resetIdentifierProblem(value: string, channel: Channel): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter the email or phone number on your account.";
  if (channel === "sms") {
    return isGhanaPhone(trimmed) ? null : "To get a code by SMS, enter your phone number.";
  }
  if (trimmed.includes("@")) {
    return EMAIL.test(trimmed) ? null : "Enter an email address like you@school.edu.gh.";
  }
  return isGhanaPhone(trimmed) ? null : "Enter an email address, or a Ghana phone number.";
}

function CodeStep({ phone, sent }: { phone: string; sent: ResetSent }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const countdown = useCountdown(sent.resend_after_seconds ?? 30);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = codeProblem(code) ?? undefined;
    setError(found);
    setProblem(null);
    if (found) return;
    setBusy(true);
    try {
      const token = await verifyResetCode({ phone, code: cleanCode(code) });
      router.push(`/reset-password?token=${encodeURIComponent(token)}`);
    } catch (failure) {
      setProblem(messageOf(failure));
      setBusy(false);
    }
  }

  async function resend() {
    if (countdown.left > 0) return;
    setProblem(null);
    try {
      const again = await requestReset({ identifier: phone, channel: "sms" });
      countdown.restart(again.resend_after_seconds ?? 30);
      setNotice("If the number is on an account, we’ve sent a new code.");
    } catch (failure) {
      setProblem(messageOf(failure));
    }
  }

  return (
    <>
      <BackToSignIn />
      <AuthHeading title="Enter your code">
        If {sent.sent_to || phone} is on an account here, we’ve texted it a 6-digit code. It expires
        in {Math.round((sent.expires_in_seconds ?? 300) / 60)} minutes.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div role="status" className={notice && !problem ? "" : "sr-only"}>
          {notice && !problem && <Alert tone="success">{notice}</Alert>}
        </div>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <CodeField value={code} onChange={setCode} error={error} focusFirst />
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Checking…">
          Continue
        </Button>
      </form>
      <button
        type="button"
        onClick={() => void resend()}
        aria-disabled={countdown.left > 0 || undefined}
        className="mt-4 min-h-11 font-sans text-body-sm font-bold text-success underline underline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:no-underline"
      >
        {countdown.left > 0 ? `Resend code (${countdownText(countdown.left)})` : "Resend code"}
      </button>
    </>
  );
}

function RequestStep({ onSent }: { onSent: (identifier: string, sent: ResetSent) => void }) {
  const [identifier, setIdentifier] = useState("");
  const [channel, setChannel] = useState<Channel>("email");
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = resetIdentifierProblem(identifier, channel) ?? undefined;
    setError(found);
    setProblem(null);
    if (found) return;
    setBusy(true);
    try {
      onSent(identifier.trim(), await requestReset({ identifier: identifier.trim(), channel }));
    } catch (failure) {
      if (failure instanceof ApiError && failure.fieldErrors.identifier?.[0]) {
        setError(failure.fieldErrors.identifier[0]);
      } else {
        setProblem(messageOf(failure));
      }
      setBusy(false);
    }
  }

  return (
    <>
      <BackToSignIn />
      <AuthHeading title="Forgot your password?">
        Enter the email or phone number on your account. We’ll send you a reset link or code.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field label="Email or phone number" required error={error}>
          {(control) => (
            <Input
              {...control}
              autoComplete="username"
              spellCheck={false}
              placeholder="you@school.edu.gh or 024 000 0000"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />
          )}
        </Field>
        <FieldSet legend="How should we send it?">
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-body-sm text-ink">
            {(
              [
                ["email", "Send a link by email"],
                ["sms", "Send a code by SMS"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                <input
                  type="radio"
                  name="reset-channel"
                  value={value}
                  checked={channel === value}
                  onChange={() => setChannel(value)}
                  className="size-5 cursor-pointer accent-success"
                />
                {label}
              </label>
            ))}
          </div>
        </FieldSet>
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Sending…">
          Send reset instructions
        </Button>
        <Alert tone="info">
          Parents and students without email can ask the school office to reset their password.
        </Alert>
      </form>
    </>
  );
}

function Flow() {
  const [sent, setSent] = useState<{ identifier: string; result: ResetSent } | null>(null);

  if (sent?.result.channel === "sms") {
    return <CodeStep phone={sent.identifier} sent={sent.result} />;
  }
  if (sent) {
    return (
      <>
        <BackToSignIn />
        <AuthHeading title="Check your email">
          If {sent.identifier} is on an account here, we’ve emailed it a link to set a new password.
          The link works for 60 minutes.
        </AuthHeading>
        <div role="status">
          <Alert tone="info">
            Nothing arrived? Check your spam folder, or try again with your phone number and choose
            “Send a code by SMS”.
          </Alert>
        </div>
        <Button variant="outline" className="mt-5" onClick={() => setSent(null)}>
          Try again
        </Button>
      </>
    );
  }
  return <RequestStep onSent={(identifier, result) => setSent({ identifier, result })} />;
}

/** Screen 03/10. The answer is the same whether or not an account matches. */
export function ForgotPasswordPage() {
  return (
    <AuthShell>
      <Flow />
    </AuthShell>
  );
}
