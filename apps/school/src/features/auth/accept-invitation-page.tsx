"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { brand } from "@repo/ui/brand";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PasswordInput } from "@repo/ui/password-input";
import { Spinner } from "@repo/ui/spinner";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { siteUrl } from "@/config/env";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, clock, dayMonth, longDate, parseDay } from "@/lib/format";

import { acceptInvitation, inspectInvitation } from "./api";
import { PasswordChecklist } from "./auth-parts";
import { AuthHeading, AuthShell } from "./auth-shell";
import { checkPassword, confirmProblem, passwordProblem, strength } from "./password-rules";
import type { Invitation } from "./schemas";
import { useSetMe } from "./session";

function useInvitation(token: string) {
  return useQuery({
    queryKey: ["school", "invitation", token],
    queryFn: () => inspectInvitation(token),
    enabled: token !== "",
    retry: false,
    staleTime: Infinity,
  });
}

function PanelRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-white/8 px-5 py-3.5 font-sans">
      <dt className="text-body-sm text-on-dark-muted">{label}</dt>
      <dd className="text-right text-body-sm font-bold text-white">{value}</dd>
    </div>
  );
}

/** 03/09's left panel: who it's for and, for the school's first admins, the plan. */
function InvitationPanel({
  invitation,
  schoolName,
}: {
  invitation: Invitation;
  schoolName: string;
}) {
  const admin = invitation.two_step_recommended;
  const plan = invitation.school.plan;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="font-display text-display-2xl text-white">
        {admin
          ? `Your school is ready, ${invitation.full_name}.`
          : `Welcome to ${schoolName}, ${invitation.full_name}.`}
      </p>
      <p className="font-body text-lead text-on-dark">
        {admin
          ? `The ${brand.name} team has created your school account and its own secure database. Set a password to start setup.`
          : `${schoolName} has invited you as ${invitation.role.name}. Set a password to start.`}
      </p>
      <dl className="flex flex-col gap-2">
        <PanelRow label="Sign-in address" value={invitation.school.sign_in_address} />
        {admin && plan && (
          <PanelRow
            label="Plan"
            value={`${plan.label} · ${cedis(plan.price_per_student)} / student`}
          />
        )}
        {admin && plan?.trial_ends_on && (
          <PanelRow label="Free trial" value={`Until ${longDate(parseDay(plan.trial_ends_on))}`} />
        )}
      </dl>
    </div>
  );
}

function AcceptForm({ token, invitation }: { token: string; invitation: Invitation }) {
  const router = useRouter();
  const setMe = useSetMe();
  const [fullName, setFullName] = useState(invitation.full_name);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [twoStep, setTwoStep] = useState(
    invitation.two_step_required || invitation.two_step_recommended,
  );
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const admin = invitation.two_step_recommended;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = {
      full_name: fullName.trim().length < 2 ? "Enter your full name." : undefined,
      password: passwordProblem(password) ?? undefined,
      confirm_password: confirmProblem(password, confirm) ?? undefined,
      accept_terms: terms ? undefined : "Accept the terms to continue.",
    };
    setErrors(found);
    setProblem(null);
    if (Object.values(found).some(Boolean)) return;
    setBusy(true);
    try {
      const result = await acceptInvitation({
        token,
        full_name: fullName.trim(),
        password,
        confirm_password: confirm,
        enable_two_step: twoStep,
        accept_terms: terms,
      });
      setMe(result.account);
      router.replace(result.redirect_to === "/setup" ? "/setup" : "/dashboard");
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields = {
          full_name: failure.fieldErrors.full_name?.[0],
          password: failure.fieldErrors.password?.[0] ?? failure.fieldErrors.new_password?.[0],
          confirm_password: failure.fieldErrors.confirm_password?.[0],
          accept_terms: failure.fieldErrors.accept_terms?.[0],
        };
        setErrors(fields);
        setProblem(Object.values(fields).some(Boolean) ? null : failure.message || FALLBACK_ERROR);
      } else {
        setProblem(FALLBACK_ERROR);
      }
      setBusy(false);
    }
  }

  const expires = new Date(invitation.expires_at);
  return (
    <>
      <AuthHeading eyebrow={`Invitation · ${invitation.role.name}`} title="Create your password" />
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {problem && (
          <Alert tone="danger" role="alert">
            {problem}
          </Alert>
        )}
        <Field label="Full name" required error={errors.full_name}>
          {(control) => (
            <Input
              {...control}
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          )}
        </Field>
        {(invitation.email || invitation.phone) && (
          <Field label={invitation.email ? "Email" : "Phone"}>
            {(control) => (
              <Input
                {...control}
                readOnly
                autoComplete="username"
                value={invitation.email || invitation.phone}
                className="bg-surface-sunken"
              />
            )}
          </Field>
        )}
        <Field
          label="New password"
          required
          error={errors.password}
          hint="Use a mix of letters, numbers and symbols"
        >
          {(control) => (
            <PasswordInput
              {...control}
              aria-describedby={[control["aria-describedby"], "invite-rules"]
                .filter(Boolean)
                .join(" ")}
              autoComplete="new-password"
              placeholder="At least 10 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        {password && (
          <PasswordChecklist
            id="invite-rules"
            rules={checkPassword(password)}
            strength={strength(password)}
          />
        )}
        <Field label="Confirm password" required error={errors.confirm_password}>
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
          label={
            invitation.two_step_required
              ? `Two-step verification (required for ${invitation.role.name}s)`
              : `Turn on two-step verification${admin ? " (recommended for admins)" : ""}`
          }
          description="We’ll text a code to your phone when you sign in on a new device."
          checked={twoStep}
          disabled={invitation.two_step_required}
          onChange={(event) => setTwoStep(event.target.checked)}
        />
        <div className="flex flex-col gap-1.5">
          <Checkbox
            label={
              <>
                I accept the {brand.name}{" "}
                <a
                  href={siteUrl("/terms")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-success underline underline-offset-2"
                >
                  terms
                </a>{" "}
                and{" "}
                <a
                  href={siteUrl("/data-processing")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-success underline underline-offset-2"
                >
                  data processing agreement
                </a>
              </>
            }
            checked={terms}
            aria-invalid={errors.accept_terms ? true : undefined}
            aria-describedby={errors.accept_terms ? "invite-terms-error" : undefined}
            onChange={(event) => setTerms(event.target.checked)}
          />
          {errors.accept_terms && (
            <p id="invite-terms-error" className="font-sans text-body-sm font-semibold text-danger">
              {errors.accept_terms}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy} loadingText="Saving…">
          {admin ? "Continue to school setup" : "Create my account"}
        </Button>
        <p className="text-center font-sans text-body-sm text-muted">
          This invitation link works until {dayMonth(expires)} at {clock(expires)}.
        </p>
      </form>
    </>
  );
}

function BrokenLink({ message }: { message: string }) {
  return (
    <>
      <AuthHeading title="This invitation doesn’t work">{message}</AuthHeading>
      <p className="font-body text-body text-ink-soft">
        Ask the person who invited you to send it again. If you already set your password,{" "}
        <Link href="/sign-in" className="font-bold text-success underline underline-offset-2">
          sign in
        </Link>
        .
      </p>
    </>
  );
}

function InvitationContent({ token }: { token: string }) {
  const invitation = useInvitation(token);
  if (!token)
    return <BrokenLink message="The link isn’t complete. Open it from your email or text again." />;
  if (invitation.isError) {
    return (
      <BrokenLink
        message={invitation.error instanceof ApiError ? invitation.error.message : FALLBACK_ERROR}
      />
    );
  }
  if (invitation.isPending) {
    return (
      <p role="status" className="flex items-center gap-3 font-sans text-body text-muted">
        <Spinner /> Opening your invitation…
      </p>
    );
  }
  return <AcceptForm token={token} invitation={invitation.data} />;
}

/** Screen 03/09: the link from an invitation email or text (/accept-invitation?token=…). */
export function AcceptInvitationPage() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const invitation = useInvitation(token);
  return (
    <AuthShell
      panel={(school) =>
        invitation.data ? (
          <InvitationPanel invitation={invitation.data} schoolName={school.name} />
        ) : null
      }
    >
      <InvitationContent token={token} />
    </AuthShell>
  );
}
