"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PasswordInput } from "@repo/ui/password-input";
import { Spinner } from "@repo/ui/spinner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toDataURL } from "qrcode";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { ConsoleLogo } from "@/features/shell/console-logo";
import { applyApiErrors, FALLBACK_ERROR } from "@/lib/forms";

import { completeSetup, inspectSetup, type SetupLink } from "./api";
import {
  inviteSchema,
  MIN_PASSWORD,
  resetSchema,
  type InviteInput,
  type InviteValues,
  type ResetInput,
  type ResetValues,
} from "./schemas";
import { useSetMe } from "./session";

type State =
  | { step: "loading" }
  | { step: "invalid"; message: string }
  | { step: "ready"; token: string; link: SetupLink; qr: string };

/** Read the token, take it out of the address bar, and ask the API who the link is for. */
async function openLink(): Promise<State> {
  const url = new URL(window.location.href);
  const token = url.searchParams.get("token");
  url.searchParams.delete("token");
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  if (!token) {
    return { step: "invalid", message: "This link is incomplete. Open it again from the email." };
  }
  try {
    const link = await inspectSetup(token);
    const qr = await toDataURL(link.authenticator.otpauth_uri, { margin: 1, width: 192 });
    return { step: "ready", token, link, qr };
  } catch (error) {
    return { step: "invalid", message: error instanceof ApiError ? error.message : FALLBACK_ERROR };
  }
}

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP", easier to type by hand. */
export function groupSecret(secret: string): string {
  return secret.replace(/(.{4})(?=.)/g, "$1 ");
}

/**
 * The page behind an invitation or 2-step reset link (CONSOLE_URL/setup?token=…).
 * The token is read once and taken out of the address bar, so it isn't left in the
 * browser's history; it's only ever sent in a POST body.
 */
export function SetupFlow() {
  const [state, setState] = useState<State>({ step: "loading" });
  // Opened once, even when React runs the effect twice in development: a second "inspect"
  // could leave the server with a different authenticator secret than the QR shown.
  const opening = useRef<Promise<State> | null>(null);

  useEffect(() => {
    opening.current ??= openLink();
    let cancelled = false;
    void opening.current.then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-7">
      <ConsoleLogo placement="card" />
      {state.step === "loading" && (
        <p role="status" className="flex items-center gap-3 text-body text-muted">
          <Spinner /> Opening your link…
        </p>
      )}
      {state.step === "invalid" && (
        <>
          <h1 className="text-display-lg">This link can’t be used</h1>
          <Alert tone="danger" role="alert">
            {state.message}
          </Alert>
          <Button asChild variant="outline">
            <Link href="/sign-in">Go to sign in</Link>
          </Button>
        </>
      )}
      {state.step === "ready" && <SetupReady token={state.token} link={state.link} qr={state.qr} />}
    </div>
  );
}

function Authenticator({ link, qr }: { link: SetupLink; qr: string }) {
  return (
    <section aria-labelledby="authenticator-heading" className="flex flex-col gap-3">
      <h2 id="authenticator-heading" className="font-sans text-title">
        1. Add the console to your authenticator app
      </h2>
      <p className="text-body-sm text-muted">
        Scan this with Google Authenticator, Microsoft Authenticator or 1Password.
      </p>
      <div className="flex flex-wrap items-center gap-5 rounded-xl bg-surface-sunken p-4">
        {/* A data: URL made in the browser; next/image would add nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qr}
          width={144}
          height={144}
          alt={`QR code for ${link.email}`}
          className="rounded-lg bg-white"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-caption text-muted">Can’t scan? Enter this key:</p>
          <p className="font-mono text-body font-semibold break-all text-ink">
            {groupSecret(link.authenticator.secret)}
          </p>
        </div>
      </div>
    </section>
  );
}

function SetupReady({ token, link, qr }: { token: string; link: SetupLink; qr: string }) {
  return link.purpose === "invite" ? (
    <InviteForm token={token} link={link} qr={qr} />
  ) : (
    <ResetForm token={token} link={link} qr={qr} />
  );
}

function useFinish() {
  const router = useRouter();
  const setMe = useSetMe();
  return async (values: Parameters<typeof completeSetup>[0]) => {
    setMe(await completeSetup(values));
    router.replace("/");
  };
}

function InviteForm({ token, link, qr }: { token: string; link: SetupLink; qr: string }) {
  const finish = useFinish();
  const [problem, setProblem] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteInput, unknown, InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { full_name: link.full_name, password: "", confirm: "", code: "" },
    mode: "onTouched",
  });

  async function onSubmit(values: InviteValues) {
    setProblem(null);
    try {
      await finish({
        token,
        full_name: values.full_name,
        password: values.password,
        code: values.code,
      });
    } catch (error) {
      setProblem(applyApiErrors(error, setError, ["full_name", "password", "code"]));
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-display-lg">Join the console</h1>
        <p className="text-body text-muted">
          You’re invited as <strong className="text-ink">{link.role_label}</strong> ({link.email}).
        </p>
      </div>
      <Authenticator link={link} qr={qr} />
      <form
        noValidate
        aria-label="Finish joining"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-5"
      >
        <h2 className="font-sans text-title">2. Your name, password and first code</h2>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field id="setup-name" label="Full name" error={errors.full_name?.message} required>
          {(control) => <Input {...control} {...register("full_name")} autoComplete="name" />}
        </Field>
        <Field
          id="setup-password"
          label="New password"
          hint={`At least ${MIN_PASSWORD} characters. Avoid common words.`}
          error={errors.password?.message}
          required
        >
          {(control) => (
            <PasswordInput {...control} {...register("password")} autoComplete="new-password" />
          )}
        </Field>
        <Field id="setup-confirm" label="Type it again" error={errors.confirm?.message} required>
          {(control) => (
            <PasswordInput {...control} {...register("confirm")} autoComplete="new-password" />
          )}
        </Field>
        <Field
          id="setup-code"
          label="Code from your authenticator app"
          error={errors.code?.message}
          required
        >
          {(control) => (
            <Input
              {...control}
              {...register("code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              maxLength={7}
            />
          )}
        </Field>
        <Button type="submit" size="lg" loading={isSubmitting} loadingText="Joining…">
          Join and sign in
        </Button>
      </form>
    </>
  );
}

function ResetForm({ token, link, qr }: { token: string; link: SetupLink; qr: string }) {
  const finish = useFinish();
  const [problem, setProblem] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetInput, unknown, ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", code: "" },
    mode: "onTouched",
  });

  async function onSubmit(values: ResetValues) {
    setProblem(null);
    try {
      await finish({ token, password: values.password, code: values.code });
    } catch (error) {
      setProblem(applyApiErrors(error, setError, ["password", "code"]));
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-display-lg">Set up a new authenticator</h1>
        <p className="text-body text-muted">
          For {link.full_name || link.email}. Your old authenticator stops working once you finish.
        </p>
      </div>
      <Authenticator link={link} qr={qr} />
      <form
        noValidate
        aria-label="Finish 2-step reset"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-5"
      >
        <h2 className="font-sans text-title">2. Confirm it’s you</h2>
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field
          id="reset-password"
          label="Your current password"
          error={errors.password?.message}
          required
        >
          {(control) => (
            <PasswordInput {...control} {...register("password")} autoComplete="current-password" />
          )}
        </Field>
        <Field
          id="reset-code"
          label="Code from your authenticator app"
          error={errors.code?.message}
          required
        >
          {(control) => (
            <Input
              {...control}
              {...register("code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              maxLength={7}
            />
          )}
        </Field>
        <Button type="submit" size="lg" loading={isSubmitting} loadingText="Saving…">
          Save and sign in
        </Button>
      </form>
    </>
  );
}
