"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Card, CardHeader, CardTitle } from "@repo/ui/card";
import { Skeleton } from "@repo/ui/skeleton";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/forms";

import { usePreferences, useSavePreferences, type Preference } from "./api";

const CHANNELS = [
  { key: "in_app", label: "In-app" },
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
] as const;

type Channel = (typeof CHANNELS)[number]["key"];

function PreferencesForm({ saved }: { saved: Preference[] }) {
  const save = useSavePreferences();
  const [rows, setRows] = useState(saved);
  const [base, setBase] = useState(saved);
  const [done, setDone] = useState(false);
  // The server's copy changed (saved here or elsewhere) and nothing is being edited: follow it.
  const dirty = JSON.stringify(rows) !== JSON.stringify(base);
  if (saved !== base && !dirty) {
    setBase(saved);
    setRows(saved);
  }

  function toggle(event: string, channel: Channel, value: boolean) {
    setDone(false);
    setRows((current) =>
      current.map((row) => (row.event === event ? { ...row, [channel]: value } : row)),
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(rows, {
          onSuccess: (data) => {
            setBase(data.preferences);
            setRows(data.preferences);
            setDone(true);
          },
        });
      }}
      className="flex flex-col gap-5"
    >
      <div className="relative -mx-2 overflow-x-auto">
        <table className="w-full min-w-[22rem] border-collapse text-left font-sans">
          <caption className="sr-only">Which channels each event reaches you on</caption>
          <thead>
            <tr className="border-b border-line text-micro font-bold tracking-[0.08em] text-muted uppercase">
              <th scope="col" className="px-2 py-3">
                Event
              </th>
              {CHANNELS.map((channel) => (
                <th key={channel.key} scope="col" className="px-2 py-3 text-center">
                  {channel.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.event} className="border-b border-line last:border-0">
                <th scope="row" className="px-2 py-3.5 text-body-sm font-semibold text-ink">
                  {row.label}
                </th>
                {CHANNELS.map((channel) => (
                  <td key={channel.key} className="px-2 py-3.5 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${row.label}: ${channel.label}`}
                      checked={row[channel.key]}
                      onChange={(event) => toggle(row.event, channel.key, event.target.checked)}
                      className="size-5 cursor-pointer accent-success"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {save.isError && (
        <Alert tone="danger" role="alert">
          {save.error.message || FALLBACK_ERROR}
        </Alert>
      )}
      <div className="flex items-center gap-4">
        <Button
          type="submit"
          variant="brand"
          size="sm"
          loading={save.isPending}
          loadingText="Saving…"
        >
          Save
        </Button>
        <p role="status" className="font-sans text-body-sm text-success">
          {done && !dirty ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}

/** "How I'm notified" (02/13): each person's own channels per event. */
export function PreferencesCard() {
  const preferences = usePreferences();
  return (
    <Card aria-labelledby="preferences-heading">
      <CardHeader>
        <CardTitle id="preferences-heading">How I’m notified</CardTitle>
      </CardHeader>
      {preferences.isPending && <Skeleton className="h-64 rounded-lg" />}
      {preferences.isError && (
        <p className="font-sans text-body-sm text-danger">We couldn’t load your settings.</p>
      )}
      {preferences.data && <PreferencesForm saved={preferences.data.preferences} />}
    </Card>
  );
}
