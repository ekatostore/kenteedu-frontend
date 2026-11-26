"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, MessageSquareText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError } from "@/lib/api/errors";

import { signInWithPassword, type School, type SignInResult } from "../api";
import { passwordSignInSchema, type PasswordSignIn, type PasswordSignInInput } from "../schemas";
import { AuthHeading, OrDivider } from "./auth-heading";
import { SchoolCard } from "./school-card";

const FALLBACK_ERROR = "Something went wrong. Please try again.";

export interface PasswordSignInFormProps {
  school: School;
  defaultIdentifier?: string;
  onChangeSchool: () => void;
  /** Switch to an SMS code, carrying over what was typed. */
  onUseCode: (identifier: string) => void;
  onForgotPassword: (identifier: string) => void;
  onSignedIn: (result: SignInResult) => void;
  autoFocusHeading?: boolean;
}

/** Step 2: sign in to the chosen school with an email or phone number and a password. */
export function PasswordSignInForm({
  school,
  defaultIdentifier = "",
  onChangeSchool,
  onUseCode,
  onForgotPassword,
  onSignedIn,
  autoFocusHeading = false,
}: PasswordSignInFormProps) {
  const {
    register,
    handleSubmit,
    getValues,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PasswordSignInInput, unknown, PasswordSignIn>({
    resolver: zodResolver(passwordSignInSchema),
    // "Keep me signed in" starts off: many schools share computers.
    defaultValues: { identifier: defaultIdentifier, password: "", remember: false },
    mode: "onTouched",
  });

  const [serverError, setServerError] = useState<{ message: string; locked: boolean } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const pending = abortRef;
    return () => pending.current?.abort();
  }, []);

  async function onSubmit(values: PasswordSignIn) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setServerError(null);

    try {
      onSignedIn(await signInWithPassword(school, values, { signal: controller.signal }));
    } catch (error) {
      if (controller.signal.aborted) return;
      const apiError = error instanceof ApiError ? error : null;
      setServerError({
        message: apiError?.message ?? FALLBACK_ERROR,
        locked: apiError?.status === 429,
      });
      if (apiError?.status === 401) {
        // Wrong details: keep the email/phone, clear the password and go back to it.
        resetField("password");
        setFocus("password");
      }
    }
  }

  const identifier = () => getValues("identifier").trim();

  return (
    <div className="flex flex-col gap-7">
      <AuthHeading
        focusOnMount={autoFocusHeading}
        title="Akwaaba — welcome back"
        lead={<p>Sign in with the email or phone number your school has for you.</p>}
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

      <form
        noValidate
        aria-label={`Sign in to ${school.name}`}
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-5"
      >
        {serverError && (
          <Alert tone="danger" role="alert" title="You’re not signed in">
            <p>{serverError.message}</p>
            {serverError.locked && (
              <button
                type="button"
                onClick={() => onForgotPassword(identifier())}
                className="mt-1 cursor-pointer font-semibold underline underline-offset-2"
              >
                Reset your password
              </button>
            )}
          </Alert>
        )}

        <Field
          id="signin-identifier"
          label="Email or phone number"
          error={errors.identifier?.message}
          required
        >
          {(control) => (
            <Input
              {...control}
              {...register("identifier")}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>

        <div className="flex flex-col gap-1">
          <Field id="signin-password" label="Password" error={errors.password?.message} required>
            {(control) => (
              <PasswordInput
                {...control}
                {...register("password")}
                autoComplete="current-password"
              />
            )}
          </Field>
          <button
            type="button"
            onClick={() => onForgotPassword(identifier())}
            className="min-h-11 cursor-pointer self-end rounded-md px-1 text-label text-ink-soft underline underline-offset-2 hover:text-ink"
          >
            Forgot password?
          </button>
        </div>

        <Checkbox
          {...register("remember")}
          label="Keep me signed in on this device"
          description="Leave this unticked on a shared or public computer."
        />

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={isSubmitting}
          loadingText="Signing in…"
        >
          <LogIn aria-hidden="true" />
          Sign in
        </Button>
      </form>

      <OrDivider />

      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => onUseCode(identifier())}
      >
        <MessageSquareText aria-hidden="true" />
        Sign in with a code by SMS
      </Button>

      <p className="text-center text-body-sm text-muted">
        Parents and students: use the details your school gave you. If you can’t sign in, your
        school office can reset your account.
      </p>
    </div>
  );
}
