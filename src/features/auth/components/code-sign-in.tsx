"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LogIn, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isProduction } from "@/config/env";
import { ApiError } from "@/lib/api/errors";
import { isGhanaPhone } from "@/lib/ghana";

import {
  DEMO_CODE,
  requestSignInCode,
  verifySignInCode,
  type School,
  type SignInResult,
} from "../api";
import {
  codeRequestSchema,
  codeVerifySchema,
  type CodeRequest,
  type CodeRequestInput,
  type CodeVerify,
  type CodeVerifyInput,
} from "../schemas";
import { AuthHeading, OrDivider } from "./auth-heading";
import { SchoolCard } from "./school-card";

const FALLBACK_ERROR = "Something went wrong. Please try again.";

interface SentCode {
  phone: string;
  sentTo: string;
  resendAfterSeconds: number;
  /** Date.now() when the code was sent — set in an event handler, never during render. */
  sentAt: number;
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : FALLBACK_ERROR;
}

/** Cancels the request still in flight when the component unmounts. */
function useAbortOnUnmount() {
  const ref = useRef<AbortController | null>(null);
  useEffect(() => {
    const pending = ref;
    return () => pending.current?.abort();
  }, []);
  return () => {
    ref.current?.abort();
    ref.current = new AbortController();
    return ref.current;
  };
}

function RequestCodeForm({
  school,
  defaultPhone,
  onSent,
}: {
  school: School;
  defaultPhone: string;
  onSent: (sent: SentCode) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CodeRequestInput, unknown, CodeRequest>({
    resolver: zodResolver(codeRequestSchema),
    defaultValues: { phone: defaultPhone },
    mode: "onTouched",
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const nextController = useAbortOnUnmount();

  async function onSubmit({ phone }: CodeRequest) {
    const controller = nextController();
    setServerError(null);
    try {
      const result = await requestSignInCode(school, { phone }, { signal: controller.signal });
      onSent({ phone, ...result, sentAt: Date.now() });
    } catch (error) {
      if (!controller.signal.aborted) setServerError(errorMessage(error));
    }
  }

  return (
    <form
      noValidate
      aria-label="Send a sign-in code"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-5"
    >
      {serverError && (
        <Alert tone="danger" role="alert" title="We couldn’t send a code">
          {serverError}
        </Alert>
      )}
      <Field
        id="code-phone"
        label="Phone number"
        hint="The number your school has for you, like 024 123 4567."
        error={errors.phone?.message}
        required
      >
        {(control) => (
          <Input
            {...control}
            {...register("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
        )}
      </Field>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={isSubmitting}
        loadingText="Sending…"
      >
        <Send aria-hidden="true" />
        Send code
      </Button>
    </form>
  );
}

function VerifyCodeForm({
  school,
  sent,
  onResent,
  onChangeNumber,
  onSignedIn,
}: {
  school: School;
  sent: SentCode;
  onResent: (sent: SentCode) => void;
  onChangeNumber: () => void;
  onSignedIn: (result: SignInResult) => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<CodeVerifyInput, unknown, CodeVerify>({
    resolver: zodResolver(codeVerifySchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [now, setNow] = useState(sent.sentAt);
  const nextVerify = useAbortOnUnmount();
  const nextResend = useAbortOnUnmount();

  const secondsLeft = Math.max(
    0,
    Math.ceil((sent.sentAt + sent.resendAfterSeconds * 1000 - now) / 1000),
  );
  const waiting = secondsLeft > 0;

  // Tick once a second until a new code may be requested.
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waiting, sent.sentAt]);

  async function onSubmit({ code }: CodeVerify) {
    const controller = nextVerify();
    setServerError(null);
    try {
      onSignedIn(
        await verifySignInCode(school, { phone: sent.phone, code }, { signal: controller.signal }),
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      const fieldMessage = error instanceof ApiError ? error.fieldErrors.code?.[0] : undefined;
      if (fieldMessage) {
        resetField("code");
        setError("code", { message: fieldMessage });
        setFocus("code");
      } else {
        setServerError(errorMessage(error));
      }
    }
  }

  async function resend() {
    if (waiting || resendStatus === "sending") return;
    const controller = nextResend();
    setServerError(null);
    setResendStatus("sending");
    try {
      const result = await requestSignInCode(
        school,
        { phone: sent.phone },
        { signal: controller.signal },
      );
      const sentAt = Date.now();
      setNow(sentAt);
      onResent({ ...sent, ...result, sentAt });
      setResendStatus("sent");
    } catch (error) {
      if (controller.signal.aborted) return;
      setResendStatus("idle");
      setServerError(errorMessage(error));
    }
  }

  const countdown = `0:${String(secondsLeft).padStart(2, "0")}`;

  return (
    <form
      noValidate
      aria-label="Enter your sign-in code"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-5"
    >
      {!isProduction && (
        <Alert tone="info" title="Preview only">
          No SMS is sent yet. Use the demo code{" "}
          <span className="font-mono font-bold tabular-nums">{DEMO_CODE}</span>.
        </Alert>
      )}
      {serverError && (
        <Alert tone="danger" role="alert" title="You’re not signed in">
          {serverError}
        </Alert>
      )}

      <Field id="code-value" label="6-digit code" error={errors.code?.message} required>
        {(control) => (
          <Input
            {...control}
            {...register("code")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            className="font-mono text-title tracking-[0.3em] tabular-nums"
          />
        )}
      </Field>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={isSubmitting}
        loadingText="Checking…"
      >
        <LogIn aria-hidden="true" />
        Verify and sign in
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-label">
        <button
          type="button"
          onClick={resend}
          aria-disabled={waiting || resendStatus === "sending" || undefined}
          className="min-h-11 cursor-pointer rounded-md px-1 text-ink-soft underline underline-offset-2 hover:text-ink aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:no-underline"
        >
          {resendStatus === "sending"
            ? "Sending a new code…"
            : waiting
              ? `Send a new code in ${countdown}`
              : "Send a new code"}
        </button>
        <button
          type="button"
          onClick={onChangeNumber}
          className="min-h-11 cursor-pointer rounded-md px-1 text-ink-soft underline underline-offset-2 hover:text-ink"
        >
          Use a different number
        </button>
      </div>
      <p role="status" className="text-caption text-success-ink empty:hidden">
        {resendStatus === "sent" ? `We sent a new code to ${sent.sentTo}.` : ""}
      </p>
    </form>
  );
}

export interface CodeSignInProps {
  school: School;
  /** What was typed on the password screen; used if it is a phone number. */
  defaultIdentifier?: string;
  onUsePassword: () => void;
  onChangeSchool: () => void;
  onSignedIn: (result: SignInResult) => void;
  autoFocusHeading?: boolean;
}

/** Sign in with a one-time code sent by SMS: ask for the number, then the code. */
export function CodeSignIn({
  school,
  defaultIdentifier = "",
  onUsePassword,
  onChangeSchool,
  onSignedIn,
  autoFocusHeading = false,
}: CodeSignInProps) {
  const [sent, setSent] = useState<SentCode | null>(null);
  const [stepChanged, setStepChanged] = useState(false);
  const defaultPhone = isGhanaPhone(defaultIdentifier) ? defaultIdentifier : "";

  return (
    <div className="flex flex-col gap-7">
      <AuthHeading
        key={sent ? "verify" : "request"}
        focusOnMount={autoFocusHeading || stepChanged}
        title={sent ? "Enter your code" : "Sign in with a code"}
        lead={
          sent ? (
            <p>
              We sent a 6-digit code by SMS to{" "}
              <span className="font-semibold text-ink tabular-nums">{sent.sentTo}</span>. It can
              take a minute to arrive.
            </p>
          ) : (
            <p>We’ll text a 6-digit code to your phone. No password needed.</p>
          )
        }
      />

      <SchoolCard
        school={school}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={onChangeSchool}
            aria-label={`Change school (currently ${school.name})`}
          >
            Change
          </Button>
        }
      />

      {sent ? (
        <VerifyCodeForm
          school={school}
          sent={sent}
          onResent={setSent}
          onSignedIn={onSignedIn}
          onChangeNumber={() => {
            setSent(null);
            setStepChanged(true);
          }}
        />
      ) : (
        <RequestCodeForm
          school={school}
          defaultPhone={defaultPhone}
          onSent={(value) => {
            setSent(value);
            setStepChanged(true);
          }}
        />
      )}

      <OrDivider />

      <Button variant="outline" size="lg" className="w-full" onClick={onUsePassword}>
        <KeyRound aria-hidden="true" />
        Use password instead
      </Button>
    </div>
  );
}
