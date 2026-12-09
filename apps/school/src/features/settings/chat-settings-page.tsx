"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { NativeSelect } from "@repo/ui/native-select";
import { Switch } from "@repo/ui/switch";
import { useConfirm } from "@repo/ui/confirm";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { useChatSettings, useSaveChatSettings, type ChatSettings } from "@/features/messages/api";
import { Swatch } from "@/features/messages/wallpaper-dialog";
import { WALLPAPERS, wallpaperStyle } from "@/features/messages/wallpapers";
import { FALLBACK_ERROR } from "@/lib/api";

import { SettingsFrame, TabError, TabLoading } from "./settings-shell";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

export function retentionLabel(days: number): string {
  if (days === 0) return "Keep everything";
  if (days % 365 === 0) return days === 365 ? "1 year" : `${days / 365} years`;
  return `${Math.round(days / 30)} months`;
}

const card = "flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

function Form({ data }: { data: ChatSettings }) {
  const confirm = useConfirm();
  const save = useSaveChatSettings();
  const [values, setValues] = useState({
    retention_days: data.retention_days,
    office_hours: data.office_hours,
    link_previews: data.link_previews,
    default_wallpaper: data.default_wallpaper,
  });
  const changed =
    values.retention_days !== data.retention_days ||
    values.office_hours !== data.office_hours ||
    values.link_previews !== data.link_previews ||
    values.default_wallpaper !== data.default_wallpaper;
  const shorter =
    data.retention_days === 0 ||
    (values.retention_days !== 0 && values.retention_days < data.retention_days);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (
          shorter &&
          values.retention_days !== data.retention_days &&
          !(await confirm({
            title: `Keep messages for ${retentionLabel(values.retention_days).toLowerCase()}?`,
            description: `Messages and files older than ${retentionLabel(values.retention_days).toLowerCase()} will be removed tonight, and can’t be brought back.`,
            confirmLabel: "Save and remove",
          }))
        )
          return;
        save.mutate(values);
      }}
    >
      {save.isSuccess && !changed && (
        <Alert tone="success" role="status">
          Saved.
        </Alert>
      )}
      {save.error && (
        <Alert tone="danger" role="alert">
          {problemOf(save.error)}
        </Alert>
      )}
      <section className={card} aria-labelledby="chat-retention">
        <h2 id="chat-retention" className="text-title text-ink">
          Keep messages for
        </h2>
        <p className="font-sans text-body-sm text-muted">
          Each night, chat messages and files older than this are removed. Messages someone has
          reported stay until the report is reviewed. Edits and deletions stay in the audit log.
        </p>
        <NativeSelect
          aria-labelledby="chat-retention"
          value={String(values.retention_days)}
          onChange={(event) => setValues({ ...values, retention_days: Number(event.target.value) })}
          wrapperClassName="max-w-xs"
        >
          {data.retention_choices.map((days) => (
            <option key={days} value={days}>
              {retentionLabel(days)}
            </option>
          ))}
        </NativeSelect>
      </section>
      <section className={card} aria-labelledby="chat-office-hours">
        <h2 id="chat-office-hours" className="text-title text-ink">
          Office hours
        </h2>
        <p className="font-sans text-body-sm text-muted">
          Parents and students see this when they message staff, so they know when to expect a
          reply. Leave it empty to show nothing.
        </p>
        <textarea
          aria-labelledby="chat-office-hours"
          rows={2}
          maxLength={300}
          placeholder="Mon–Fri, 7:30am–4:00pm. Replies may take a school day."
          value={values.office_hours}
          onChange={(event) => setValues({ ...values, office_hours: event.target.value })}
          className="rounded-lg border border-field bg-surface-raised px-4 py-2.5 font-sans text-body text-ink focus-visible:outline-3 focus-visible:outline-success"
        />
      </section>
      <section className={card} aria-labelledby="chat-wallpaper">
        <h2 id="chat-wallpaper" className="text-title text-ink">
          Default wallpaper
        </h2>
        <p className="font-sans text-body-sm text-muted">
          The background behind everyone’s chats until they choose their own in My profile.
        </p>
        <fieldset className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
          <legend className="sr-only">Default wallpaper</legend>
          {WALLPAPERS.filter(
            (w) => data.wallpapers.length === 0 || data.wallpapers.includes(w.key),
          ).map((w) => (
            <Swatch
              key={w.key}
              name="default-wallpaper"
              value={w.key}
              checked={values.default_wallpaper === w.key}
              onChoose={(key) => setValues({ ...values, default_wallpaper: key })}
              label={w.label}
              style={wallpaperStyle(w.key)}
            />
          ))}
        </fieldset>
      </section>
      <section className={card} aria-labelledby="chat-links">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="chat-links" className="text-title text-ink">
              Link previews
            </h2>
            <p className="font-sans text-body-sm text-muted">
              Show the title and description of a web page someone links to. The school’s server
              fetches the page; no pictures are loaded.
            </p>
          </div>
          <Switch
            label="Link previews"
            checked={values.link_previews}
            onCheckedChange={(on) => setValues({ ...values, link_previews: on })}
          />
        </div>
      </section>
      <div>
        <Button type="submit" disabled={!changed} loading={save.isPending} loadingText="Saving…">
          Save chat settings
        </Button>
      </div>
    </form>
  );
}

function Status() {
  const found = useChatSettings();
  return (
    <SettingsFrame tab="chat">
      {found.isPending ? (
        <TabLoading />
      ) : found.isError ? (
        <TabError message={problemOf(found.error)} onRetry={() => void found.refetch()} />
      ) : (
        <Form data={found.data} />
      )}
    </SettingsFrame>
  );
}

export function ChatSettingsPage() {
  const { can } = useSession();
  if (!can("settings", "edit")) {
    return (
      <SettingsFrame tab="chat">
        <span />
      </SettingsFrame>
    );
  }
  return <Status />;
}
