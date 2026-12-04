"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PasswordInput } from "@repo/ui/password-input";
import { Lock } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConsoleLogo } from "@/features/shell/console-logo";
import { applyApiErrors } from "@/lib/forms";

import { signIn } from "./api";
import { safeNext } from "./paths";
import { signInSchema, type SignInInput, type SignInValues } from "./schemas";
import { useSetMe } from "./session";

/** Screen 01: work email, password and authenticator code on one form. */
export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setMe = useSetMe();
  const next = safeNext(params.get("next"));
  const sessionEnded = params.get("ended") === "1";
  const [problem, setProblem] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput, unknown, SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", code: "" },
    mode: "onTouched",
  });

  async function onSubmit(values: SignInValues) {
    setProblem(null);
    try {
      setMe(await signIn(values));
      router.replace(next);
    } catch (error) {
      setProblem(applyApiErrors(error, setError, ["email", "password", "code"]));
      if (error instanceof ApiError && error.code === "invalid_credentials") {
        // The API never says which part was wrong: clear the secrets, keep the email.
        resetField("password");
        resetField("code");
        setFocus("password");
      }
    }
  }

  return (
    <div className="flex flex-col gap-7">
      <ConsoleLogo placement="card" />
      <h1 className="text-display-lg">Sign in to the console</h1>

      {sessionEnded && !problem && (
        <Alert tone="info" role="status">
          Your session has ended. Please sign in again.
        </Alert>
      )}

      <form
        noValidate
        aria-label="Sign in to the console"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-5"
      >
        {problem && (
          <Alert tone="danger" role="alert" title="You’re not signed in">
            <p>{problem}</p>
          </Alert>
        )}

        <Field id="signin-email" label="Work email" error={errors.email?.message} required>
          {(control) => (
            <Input
              {...control}
              {...register("email")}
              type="email"
              autoComplete="username"
              placeholder="you@kenteedu.com"
              spellCheck={false}
            />
          )}
        </Field>

        <Field id="signin-password" label="Password" error={errors.password?.message} required>
          {(control) => (
            <PasswordInput
              {...control}
              {...register("password")}
              autoComplete="current-password"
              placeholder="Your password"
            />
          )}
        </Field>

        <Field
          id="signin-code"
          label="Authenticator code"
          hint="Two-step verification is required for all platform staff"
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

        <Button type="submit" size="lg" loading={isSubmitting} loadingText="Signing in…">
          Sign in
        </Button>
      </form>

      <p className="flex items-start gap-3 rounded-xl bg-surface-sunken px-4 py-3.5 text-body-sm text-ink-soft">
        <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Every action in the console is logged with your name and IP address.
      </p>
    </div>
  );
}
