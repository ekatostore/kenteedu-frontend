"use client";

import { ApiError } from "@repo/api";
import { Avatar } from "@repo/ui/avatar";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { Skeleton } from "@repo/ui/skeleton";
import { useState, type FormEvent } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";

import { usePreferences, useSaveAlsoEmail, type Preferences } from "./api";
import { badEmail, emailList } from "./group";

function AlsoEmail({ audience }: { audience: Preferences["onboarding_audience"] }) {
  const save = useSaveAlsoEmail();
  const saved = audience.also_email.join(", ");
  const [value, setValue] = useState(saved);
  const [base, setBase] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (saved !== base && value === base) {
    setBase(saved);
    setValue(saved);
  }

  if (!audience.can_edit_also_email) {
    return (
      <div className="flex flex-col gap-1 font-sans">
        <p className="text-label text-ink-soft">Also email</p>
        <p className="text-body-sm break-words text-ink">{saved || "Nobody else"}</p>
        <p className="text-caption text-muted">
          A Platform Super Admin can change this in Settings.
        </p>
      </div>
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const emails = emailList(value);
    const bad = badEmail(emails);
    if (bad) {
      setProblem(`“${bad}” isn’t an email address.`);
      return;
    }
    setProblem(null);
    setDone(false);
    save.mutate(emails, {
      onSuccess: () => setDone(true),
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          setProblem(FALLBACK_ERROR);
          return;
        }
        const field = Object.entries(error.fieldErrors).find(([key]) =>
          key.startsWith("onboarding_alert_emails"),
        );
        setProblem(field?.[1][0] ?? error.message);
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Field
        label="Also email"
        error={problem ?? undefined}
        hint="A shared inbox that gets every new request. Separate addresses with commas."
      >
        {(control) => (
          <Input
            {...control}
            type="text"
            inputMode="email"
            autoComplete="off"
            value={value}
            onChange={(event) => {
              setDone(false);
              setValue(event.target.value);
            }}
            placeholder="onboarding@kenteedu.com"
          />
        )}
      </Field>
      <div className="flex items-center gap-4">
        <Button
          type="submit"
          variant="outline"
          size="sm"
          loading={save.isPending}
          loadingText="Saving…"
          disabled={value.trim() === saved}
        >
          Save addresses
        </Button>
        <p role="status" className="font-sans text-body-sm text-success">
          {done ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}

/** "Who gets onboarding requests" (02/13). */
export function AudienceCard() {
  const preferences = usePreferences();
  const audience = preferences.data?.onboarding_audience;
  return (
    <Card aria-labelledby="audience-heading">
      <CardHeader className="mb-1 flex-col items-start gap-1">
        <CardTitle id="audience-heading">Who gets onboarding requests</CardTitle>
        {audience?.rule && <p className="font-sans text-body-sm text-muted">{audience.rule}</p>}
      </CardHeader>
      {preferences.isPending && <Skeleton className="mt-4 h-40 rounded-lg" />}
      {audience && (
        <div className="flex flex-col gap-5">
          <ul className="flex flex-col">
            {audience.people.map((person) => (
              <li
                key={person.id ?? person.full_name}
                className="flex items-center gap-3 border-b border-line py-4 font-sans last:border-0"
              >
                <Avatar name={person.full_name} colorKey={person.id ?? person.full_name} />
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm font-bold text-ink">{person.full_name}</p>
                  <p className="text-caption text-muted">{person.role_label}</p>
                </div>
                <Badge tone={person.notified ? "success" : "neutral"}>
                  {person.notified ? "Notified" : "Turned off"}
                </Badge>
              </li>
            ))}
          </ul>
          <AlsoEmail audience={audience} />
        </div>
      )}
    </Card>
  );
}
