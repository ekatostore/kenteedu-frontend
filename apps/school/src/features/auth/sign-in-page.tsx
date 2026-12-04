"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PasswordInput } from "@repo/ui/password-input";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useSchoolBrand } from "@/features/school/api";
import { FALLBACK_ERROR } from "@/lib/api";
import { isGhanaPhone } from "@/lib/phone";

import { requestCode, resendTwoStep, signIn, verifyCode, verifyTwoStep } from "./api";
import { CodeField, useCountdown } from "./auth-parts";
import { AccountsNote, AuthHeading, AuthShell, BackToSignIn, SignInPanel } from "./auth-shell";
import { cleanCode, codeProblem, countdownText } from "./password-rules";
import { afterSignIn } from "./paths";
import type { Challenge, CodeSent, SignInResult } from "./schemas";
import { useSetMe } from "./session";

type Step =
  | { kind: "password" }
  | { kind: "code-request" }
  | { kind: "code-verify"; phone: string; sent: CodeSent }
  | { kind: "two-step"; challenge: Challenge };

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message || FALLBACK_ERROR : FALLBACK_ERROR;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function identifierProblem(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email or phone number.";
  if (trimmed.includes("@") ? !EMAIL.test(trimmed) : !isGhanaPhone(trimmed)) {
    return "Enter an email address, or a Ghana phone number like 024 000 0000.";
  }
  return null;
}

// --- password (03/02) ----------------------------------------------------------------------------

function PasswordStep({
  onResult,
  onUseCode,
  ended,
}: {
  onResult: (result: SignInResult) => void;
  onUseCode: () => void;
  ended: boolean;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = {
      identifier: identifierProblem(identifier) ?? undefined,
      password: password ? undefined : "Enter your password.",
    };
    setErrors(found);
    setProblem(null);
    if (found.identifier || found.password) return;
    setBusy(true);
    try {
      onResult(await signIn({ identifier: identifier.trim(), password, remember }));
    } catch (error) {
      setPassword("");
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <>
      <AuthHeading title="Akwaaba — welcome back">
        Sign in to continue. Your dashboard adapts to your role.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {ended && !problem && (
          <Alert tone="info" role="status">
            Your session ended. Please sign in again.
          </Alert>
        )}
        {problem && (
          <Alert tone="danger" role="alert" title="You’re not signed in">
            {problem}
          </Alert>
        )}
        <Field label="Email or phone number" required error={errors.identifier}>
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
        <Field label="Password" required error={errors.password}>
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox
            label="Keep me signed in"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center font-sans text-body-sm font-bold text-success underline underline-offset-2"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Signing in…">
          Sign in
        </Button>
      </form>
      <div className="my-5 flex items-center gap-4 font-sans text-body-sm text-muted">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        or
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
      <Button variant="outline" size="lg" className="w-full" onClick={onUseCode}>
        Sign in with a one-time code (SMS)
      </Button>
    </>
  );
}

// --- one-time code by SMS (03/02) ----------------------------------------------------------------

function CodeRequestStep({
  onSent,
  onBack,
}: {
  onSent: (phone: string, sent: CodeSent) => void;
  onBack: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = phone.trim();
    const found = !trimmed
      ? "Enter the phone number your school has for you."
      : isGhanaPhone(trimmed)
        ? undefined
        : "Enter a Ghana phone number, like 024 000 0000.";
    setError(found);
    setProblem(null);
    if (found) return;
    setBusy(true);
    try {
      onSent(trimmed, await requestCode(trimmed));
    } catch (failure) {
      setProblem(messageOf(failure));
      setBusy(false);
    }
  }

  return (
    <>
      <BackToSignIn onClick={onBack} />
      <AuthHeading title="Sign in with a code">
        We’ll text a 6-digit code to the phone number your school has for you.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field label="Phone number" required error={error}>
          {(control) => (
            <Input
              {...control}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="024 000 0000"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Sending…">
          Text me a code
        </Button>
      </form>
    </>
  );
}

function CodeVerifyStep({
  phone,
  sent,
  onResult,
  onBack,
}: {
  phone: string;
  sent: CodeSent;
  onResult: (result: SignInResult) => void;
  onBack: () => void;
}) {
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [to, setTo] = useState(sent.sent_to);
  const countdown = useCountdown(sent.resend_after_seconds);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = codeProblem(code) ?? undefined;
    setError(found);
    setProblem(null);
    if (found) return;
    setBusy(true);
    try {
      onResult(await verifyCode({ phone, code: cleanCode(code), remember }));
    } catch (failure) {
      setProblem(messageOf(failure));
      setBusy(false);
    }
  }

  async function resend() {
    if (countdown.left > 0) return;
    setProblem(null);
    try {
      const again = await requestCode(phone);
      setTo(again.sent_to);
      countdown.restart(again.resend_after_seconds);
      setNotice("We’ve sent a new code.");
    } catch (failure) {
      setProblem(messageOf(failure));
    }
  }

  return (
    <>
      <BackToSignIn onClick={onBack} />
      <AuthHeading title="Enter your code">
        We sent a 6-digit code to {to || phone}. It expires in{" "}
        {Math.round(sent.expires_in_seconds / 60)} minutes.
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
        <Checkbox
          label="Keep me signed in"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Checking…">
          Verify and sign in
        </Button>
      </form>
      <ResendButton left={countdown.left} onResend={() => void resend()} />
    </>
  );
}

function ResendButton({ left, onResend }: { left: number; onResend: () => void }) {
  return (
    <button
      type="button"
      onClick={onResend}
      aria-disabled={left > 0 || undefined}
      className="mt-4 min-h-11 font-sans text-body-sm font-bold text-success underline underline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:no-underline"
    >
      {left > 0 ? `Resend code (${countdownText(left)})` : "Resend code"}
    </button>
  );
}

// --- two-step verification (03/12) ----------------------------------------------------------------

function TwoStepStep({
  challenge,
  onResult,
  onBack,
}: {
  challenge: Challenge;
  onResult: (result: SignInResult) => void;
  onBack: () => void;
}) {
  const [method, setMethod] = useState(challenge.method);
  const [sentTo, setSentTo] = useState(challenge.sent_to ?? "");
  const [code, setCode] = useState("");
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const countdown = useCountdown(challenge.resend_after_seconds ?? 0);
  const canUse = (other: "sms" | "totp") =>
    other !== method && (challenge.method === other || challenge.alternatives.includes(other));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = codeProblem(code) ?? undefined;
    setError(found);
    setProblem(null);
    if (found) return;
    setBusy(true);
    try {
      onResult(await verifyTwoStep({ code: cleanCode(code), method, trust_device: trust }));
    } catch (failure) {
      setCode("");
      setProblem(messageOf(failure));
      setBusy(false);
    }
  }

  async function sendSms(switching: boolean) {
    if (!switching && countdown.left > 0) return;
    setProblem(null);
    try {
      const sent = await resendTwoStep();
      setSentTo(sent.sent_to);
      setMethod("sms");
      setCode("");
      countdown.restart(sent.resend_after_seconds);
      setNotice(switching ? "We’ve texted you a code." : "We’ve sent a new code.");
    } catch (failure) {
      setProblem(messageOf(failure));
    }
  }

  const minutes = Math.round((challenge.expires_in_seconds ?? 300) / 60);
  return (
    <>
      <BackToSignIn onClick={onBack} />
      <AuthHeading title="Enter your code">
        {method === "sms"
          ? `We sent a 6-digit code to ${sentTo || "your phone"}. It expires in ${minutes} minutes.`
          : "Open your authenticator app and enter the 6-digit code it shows for this school."}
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
        <Checkbox
          label="Trust this device for 30 days"
          description="Only on a device that’s yours. You won’t be asked for a code here again for 30 days."
          checked={trust}
          onChange={(event) => setTrust(event.target.checked)}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Checking…">
          Verify
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {method === "sms" ? (
          <ResendButton left={countdown.left} onResend={() => void sendSms(false)} />
        ) : (
          <span />
        )}
        {canUse("totp") && (
          <button
            type="button"
            onClick={() => {
              setMethod("totp");
              setCode("");
              setNotice(null);
            }}
            className="min-h-11 font-sans text-body-sm font-bold text-success underline underline-offset-2"
          >
            Use authenticator app
          </button>
        )}
        {canUse("sms") && (
          <button
            type="button"
            onClick={() => void sendSms(true)}
            className="min-h-11 font-sans text-body-sm font-bold text-success underline underline-offset-2"
          >
            Text me a code instead
          </button>
        )}
      </div>
    </>
  );
}

// --- the page ------------------------------------------------------------------------------------

function SignInFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const setMe = useSetMe();
  const [step, setStep] = useState<Step>({ kind: "password" });
  const [signedIn, setSignedIn] = useState(false);

  function handle(result: SignInResult) {
    if (result.status === "two_step_required") {
      setStep({ kind: "two-step", challenge: result });
      return;
    }
    setMe(result.account);
    setSignedIn(true);
    router.replace(afterSignIn(result.redirect_to, params.get("next")));
  }

  const back = () => setStep({ kind: "password" });

  if (signedIn) {
    return (
      <p role="status" className="font-sans text-body text-muted">
        Signed in. Opening your dashboard…
      </p>
    );
  }

  switch (step.kind) {
    case "code-request":
      return (
        <CodeRequestStep
          onSent={(phone, sent) => setStep({ kind: "code-verify", phone, sent })}
          onBack={back}
        />
      );
    case "code-verify":
      return <CodeVerifyStep phone={step.phone} sent={step.sent} onResult={handle} onBack={back} />;
    case "two-step":
      return <TwoStepStep challenge={step.challenge} onResult={handle} onBack={back} />;
    default:
      return (
        <PasswordStep
          ended={params.get("ended") === "1"}
          onResult={handle}
          onUseCode={() => setStep({ kind: "code-request" })}
        />
      );
  }
}

/** Screens 03/02 and 03/12: password or SMS code, then two-step when the account has it. */
export function SignInPage() {
  return (
    <AuthShell panel={() => <SignInPanel />}>
      <SignInFlow />
      <SchoolNote />
    </AuthShell>
  );
}

/** "School accounts are created by the KenteEdu team", under every step as on 03/02. */
function SchoolNote() {
  const school = useSchoolBrand();
  return school.data ? <AccountsNote address={school.data.address} /> : null;
}
