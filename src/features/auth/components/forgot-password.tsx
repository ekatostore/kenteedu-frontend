"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/errors";

import { requestPasswordReset, type School } from "../api";
import { forgotPasswordSchema, type ForgotPassword, type ForgotPasswordInput } from "../schemas";
import { AuthHeading } from "./auth-heading";
import { SchoolCard } from "./school-card";

export interface ForgotPasswordFormProps {
  school: School;
  defaultIdentifier?: string;
  onBack: () => void;
  autoFocusHeading?: boolean;
}

/**
 * Ask for a reset link (email) or code (SMS). The confirmation reads the same whether
 * or not an account exists, so the form can't be used to find out who is enrolled.
 */
export function ForgotPasswordForm({
  school,
  defaultIdentifier = "",
  onBack,
  autoFocusHeading = false,
}: ForgotPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput, unknown, ForgotPassword>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: defaultIdentifier },
    mode: "onTouched",
  });
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const pending = abortRef;
    return () => pending.current?.abort();
  }, []);

  async function onSubmit({ identifier }: ForgotPassword) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setServerError(null);
    try {
      await requestPasswordReset(school, { identifier }, { signal: controller.signal });
      setSentTo(identifier);
    } catch (error) {
      if (controller.signal.aborted) return;
      setServerError(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
      );
    }
  }

  const backButton = (
    <Button variant="outline" size="lg" className="w-full" onClick={onBack}>
      <ArrowLeft aria-hidden="true" />
      Back to sign in
    </Button>
  );

  if (sentTo) {
    const byEmail = sentTo.includes("@");
    return (
      <div className="flex flex-col gap-7">
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-full bg-success-soft text-success-ink"
        >
          <MailCheck className="size-7" />
        </span>
        <AuthHeading
          key="sent"
          focusOnMount
          title={byEmail ? "Check your email" : "Check your phone"}
          lead={
            <div className="flex flex-col gap-3">
              <p>
                If <span className="font-semibold break-all text-ink">{sentTo}</span> belongs to an
                account at {school.name}, we’ve sent{" "}
                {byEmail ? "a link to set a new password" : "a code by SMS to set a new password"}.
                It can take a few minutes{byEmail ? " — check your spam folder too" : ""}.
              </p>
              <p>
                Nothing arrived? Your details may be different at the school. Parents and students
                can ask the school office to reset their password.
              </p>
            </div>
          }
        />
        {backButton}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AuthHeading
        focusOnMount={autoFocusHeading}
        title="Reset your password"
        lead={
          <p>
            Enter the email or phone number on your account. We’ll email you a link, or text you a
            code.
          </p>
        }
      />
      <SchoolCard school={school} />

      <form
        noValidate
        aria-label="Reset your password"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="flex flex-col gap-5"
      >
        {serverError && (
          <Alert tone="danger" role="alert" title="We couldn’t send reset instructions">
            {serverError}
          </Alert>
        )}
        <Field
          id="reset-identifier"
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
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={isSubmitting}
          loadingText="Sending…"
        >
          <Send aria-hidden="true" />
          Send reset instructions
        </Button>
      </form>

      {backButton}
    </div>
  );
}
