"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { PasswordInput } from "@repo/ui/password-input";
import { Spinner } from "@repo/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { checkResetPassword, completeReset, inspectReset } from "./api";
import { PasswordChecklist } from "./auth-parts";
import { AuthHeading, AuthShell, BackToSignIn } from "./auth-shell";
import { checkPassword, confirmProblem, passwordProblem, strength } from "./password-rules";
import type { PasswordCheck } from "./schemas";

/**
 * The checklist: the rules the browser can check at once, then the API's answer (which adds
 * "Not used before") a moment after typing stops.
 */
function useChecklist(password: string, token: string) {
  const [server, setServer] = useState<{ password: string; check: PasswordCheck } | null>(null);

  useEffect(() => {
    if (!password) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      checkResetPassword(password, token, controller.signal)
        .then((check) => setServer({ password, check }))
        .catch(() => undefined); // the form still checks on save
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [password, token]);

  const local = checkPassword(password);
  const answer = server?.password === password ? server.check : null;
  const reused = answer?.rules.find((rule) => rule.key === "not_reused");
  return {
    rules: [
      ...local,
      {
        key: "not_reused",
        label: "Not used before",
        met: Boolean(password) && (reused?.met ?? true),
      },
    ],
    strength: answer?.strength ?? strength(password),
  };
}

function ResetForm({ token, account }: { token: string; account: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const checklist = useChecklist(password, token);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = {
      password: passwordProblem(password) ?? undefined,
      confirm: confirmProblem(password, confirm) ?? undefined,
    };
    setErrors(found);
    setProblem(null);
    if (found.password || found.confirm) return;
    setBusy(true);
    try {
      await completeReset({
        token,
        new_password: password,
        confirm_password: confirm,
        sign_out_other_devices: signOutOthers,
      });
      setDone(true);
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields = {
          password: failure.fieldErrors.new_password?.[0],
          confirm: failure.fieldErrors.confirm_password?.[0],
        };
        setErrors(fields);
        setProblem(fields.password || fields.confirm ? null : failure.message || FALLBACK_ERROR);
      } else {
        setProblem(FALLBACK_ERROR);
      }
      setBusy(false);
    }
  }

  if (done) {
    return (
      <>
        <AuthHeading title="Password changed">
          You can sign in with your new password now. For your safety you’ve been signed out
          everywhere else.
        </AuthHeading>
        <div role="status" className="sr-only">
          Password changed.
        </div>
        <Button asChild size="lg" className="w-full">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <BackToSignIn />
      <AuthHeading title="Set a new password">Choose a strong password for {account}.</AuthHeading>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field label="New password" required error={errors.password}>
          {(control) => (
            <PasswordInput
              {...control}
              aria-describedby={[control["aria-describedby"], "reset-rules"]
                .filter(Boolean)
                .join(" ")}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <PasswordChecklist id="reset-rules" rules={checklist.rules} strength={checklist.strength} />
        <Field label="Confirm new password" required error={errors.confirm}>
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
        <Checkbox
          label="Sign me out of all other devices"
          description="Changing your password always signs out other devices, to keep your account safe."
          checked={signOutOthers}
          onChange={(event) => setSignOutOthers(event.target.checked)}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Saving…">
          Save new password
        </Button>
      </form>
    </>
  );
}

function ResetContent() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const link = useQuery({
    queryKey: ["school", "reset", token],
    queryFn: () => inspectReset(token),
    enabled: token !== "",
    retry: false,
    staleTime: Infinity,
  });

  if (!token || link.isError) {
    const message =
      link.error instanceof ApiError ? link.error.message : "This reset link isn’t complete.";
    return (
      <>
        <BackToSignIn />
        <AuthHeading title="This link doesn’t work">
          {token ? message : "Open the link from your email again, or ask for a new one."}
        </AuthHeading>
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Send a new link or code</Link>
        </Button>
      </>
    );
  }
  if (link.isPending) {
    return (
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> Checking your link…
      </p>
    );
  }
  return <ResetForm token={token} account={link.data.account} />;
}

/** Screen 03/11, from the emailed link or the texted code (?token=…). */
export function ResetPasswordPage() {
  return (
    <AuthShell>
      <ResetContent />
    </AuthShell>
  );
}
