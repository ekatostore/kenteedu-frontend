"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { PageHeader } from "@repo/ui/page-header";
import { PasswordInput } from "@repo/ui/password-input";
import { Check } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import type { Account } from "@/features/auth/schemas";
import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";

import { useSaveProfile } from "./api";
import {
  contactChanged,
  profileChanges,
  profileForm,
  validateProfile,
  type ProfileErrors,
  type ProfileForm,
} from "./profile-form";
import { ChatPrivacyCard } from "./chat-card";
import { DevicesCard, PasswordCard, Section, TwoStepCard } from "./security-cards";

const TABS = [
  { key: "profile", label: "Profile" },
  { key: "security", label: "Security" },
  { key: "chat", label: "Chat" }, // C1: with the Messaging module
] as const;

type Tab = (typeof TABS)[number]["key"];

function Tabs({ current, chat }: { current: Tab; chat: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="My profile" className="tab-strip mb-6">
      <ul className="flex min-w-max gap-2">
        {TABS.filter((tab) => tab.key !== "chat" || chat).map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.key === "profile" ? pathname : `${pathname}?tab=${tab.key}`}
              scroll={false}
              aria-current={tab.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                tab.key === current
                  ? "border-accent font-bold text-ink"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ProfileEditor({ account }: { account: Account }) {
  const save = useSaveProfile();
  const [base, setBase] = useState(account);
  const [form, setForm] = useState(() => profileForm(account));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saved, setSaved] = useState(false);

  const dirty =
    JSON.stringify({ ...form, current_password: "" }) !== JSON.stringify(profileForm(base));
  // Changed elsewhere (another tab) while nothing is being edited here.
  if (account !== base && !dirty) {
    setBase(account);
    setForm(profileForm(account));
  }
  const needsPassword = contactChanged(form, base);

  function set(field: keyof ProfileForm, value: string) {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  }

  function discard() {
    setForm(profileForm(base));
    setErrors({});
    save.reset();
  }

  function submit() {
    setSaved(false);
    const found = validateProfile(form, base);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const changes = profileChanges(form, base);
    if (Object.keys(changes).length === 0) return;
    save.mutate(changes, {
      onSuccess: (next) => {
        setBase(next);
        setForm(profileForm(next));
        setSaved(true);
      },
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        const fields: ProfileErrors = {};
        for (const field of [
          "full_name",
          "display_title",
          "email",
          "phone",
          "current_password",
        ] as const) {
          const message = failure.fieldErrors[field]?.[0];
          if (message) fields[field] = message;
        }
        setErrors(fields);
      },
    });
  }

  const fieldErrors = Object.keys(errors).length > 0;
  return (
    <div className="flex flex-col gap-6">
      <Section
        id="profile-heading"
        title="Profile"
        description="Visible to colleagues and, for staff, to parents of your students."
      >
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-20 items-center justify-center rounded-full bg-accent-soft font-sans text-title font-bold text-accent-ink"
          >
            {account.initials}
          </span>
          <p className="font-sans text-body-sm text-muted">
            {account.role.name}
            {account.school.name ? ` · ${account.school.name}` : ""}
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Full name" required error={errors.full_name}>
            {(control) => (
              <Input
                {...control}
                autoComplete="name"
                value={form.full_name}
                onChange={(event) => set("full_name", event.target.value)}
              />
            )}
          </Field>
          <Field
            label="Display title"
            optional
            error={errors.display_title}
            hint="How you’re greeted, e.g. Madam Owusu or Mr Mensah."
          >
            {(control) => (
              <Input
                {...control}
                maxLength={60}
                value={form.display_title}
                onChange={(event) => set("display_title", event.target.value)}
              />
            )}
          </Field>
          <Field label="Email" error={errors.email}>
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="email"
                spellCheck={false}
                value={form.email}
                onChange={(event) => set("email", event.target.value)}
              />
            )}
          </Field>
          <Field label="Phone" error={errors.phone}>
            {(control) => (
              <Input
                {...control}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={form.phone}
                onChange={(event) => set("phone", event.target.value)}
              />
            )}
          </Field>
          {needsPassword && (
            <Field
              label="Current password"
              required
              error={errors.current_password}
              hint="Needed to change your email or phone, as they’re how you sign in."
            >
              {(control) => (
                <PasswordInput
                  {...control}
                  autoComplete="current-password"
                  value={form.current_password}
                  onChange={(event) => set("current_password", event.target.value)}
                />
              )}
            </Field>
          )}
        </div>
      </Section>

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <p role="status" className="mr-auto font-sans text-body-sm text-muted">
          {save.isError
            ? ""
            : saved && !dirty
              ? "Profile saved."
              : dirty
                ? "You have unsaved changes."
                : ""}
        </p>
        {save.isError && !fieldErrors && (
          <Alert tone="danger" role="alert" className="mr-auto">
            {save.error.message || FALLBACK_ERROR}
          </Alert>
        )}
        <Button variant="ghost" className="text-success" disabled={!dirty} onClick={discard}>
          Discard
        </Button>
        <Button loading={save.isPending} loadingText="Saving…" disabled={!dirty} onClick={submit}>
          <Check aria-hidden="true" /> Save changes
        </Button>
      </div>
    </div>
  );
}

/** Screen 09/10: my details, and my account's security (password, two-step, devices). */
export function ProfilePage() {
  const { account, can } = useSession();
  const params = useSearchParams();
  const chat = can("messages");
  const wanted = params.get("tab");
  const tab: Tab =
    wanted === "security" ? "security" : wanted === "chat" && chat ? "chat" : "profile";
  return (
    <>
      <PageHeader
        eyebrow="My profile"
        title="My profile"
        description="Your personal details and account security"
        className="mb-5"
      />
      <Tabs current={tab} chat={chat} />
      {tab === "profile" ? (
        <ProfileEditor account={account} />
      ) : tab === "chat" ? (
        <ChatPrivacyCard />
      ) : (
        <div className="flex flex-col gap-6">
          <PasswordCard />
          <TwoStepCard />
          <DevicesCard />
        </div>
      )}
    </>
  );
}
