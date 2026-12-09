"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Skeleton } from "@repo/ui/skeleton";
import { Switch } from "@repo/ui/switch";
import { useState } from "react";

import { useChatPreferences, useSaveChatPreferences } from "@/features/messages/api";
import { WallpaperDialog, WallpaperPreview } from "@/features/messages/wallpaper-dialog";
import {
  PHOTO,
  effectiveWallpaper,
  findWallpaper,
  wallpaperStyle,
} from "@/features/messages/wallpapers";
import { FALLBACK_ERROR } from "@/lib/api";

import { Section } from "./security-cards";

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

export function ChatPrivacyCard() {
  const found = useChatPreferences();
  const save = useSaveChatPreferences();
  const [hours, setHours] = useState<{ start: string; end: string } | null>(null);
  const [choosing, setChoosing] = useState(false);

  if (found.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (found.isError) {
    return (
      <Alert tone="danger" role="alert">
        {found.error.message}
      </Alert>
    );
  }
  const prefs = found.data;
  const start = hours?.start ?? prefs.quiet_start;
  const end = hours?.end ?? prefs.quiet_end;
  const changedHours = start !== prefs.quiet_start || end !== prefs.quiet_end;
  const photo = prefs.wallpaper_photo?.url ?? null;
  const wallpaper = effectiveWallpaper("", prefs.wallpaper, prefs.school_wallpaper, !!photo);
  const wallpaperName =
    wallpaper === PHOTO ? "Your photo" : (findWallpaper(wallpaper)?.label ?? "School doodles");

  return (
    <div className="flex flex-col gap-6">
      <Section
        id="chat-wallpaper"
        title="Chat wallpaper"
        description="The background behind your messages. Only you see it, and any chat can have its own from its menu."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <WallpaperPreview
            style={wallpaperStyle(wallpaper, { dim: prefs.wallpaper_dim, photo })}
            className="w-full sm:w-64"
          />
          <div className="flex flex-col items-start gap-3 font-sans">
            <p className="text-body text-ink">
              <span className="font-bold">{wallpaperName}</span>
              {prefs.wallpaper === "" && <span className="text-muted"> (the school’s choice)</span>}
              {prefs.wallpaper_dim > 0 && (
                <span className="text-muted">, darkened {prefs.wallpaper_dim}%</span>
              )}
            </p>
            <Button variant="outline" onClick={() => setChoosing(true)}>
              Change wallpaper
            </Button>
          </div>
        </div>
        <WallpaperDialog scope={{ kind: "all" }} open={choosing} onOpenChange={setChoosing} />
      </Section>
      <Section
        id="chat-privacy"
        title="Privacy"
        description="Turning one off also hides other people’s from you, so it works both ways."
      >
        {save.error && (
          <Alert tone="danger" role="alert">
            {problemOf(save.error)}
          </Alert>
        )}
        <div className="flex items-start justify-between gap-4 font-sans">
          <span className="flex flex-col">
            <span className="text-body font-bold text-ink">Read receipts</span>
            <span className="text-body-sm text-muted">
              Show people when you’ve read their messages (the green ticks).
            </span>
          </span>
          <Switch
            label="Read receipts"
            checked={prefs.read_receipts}
            disabled={save.isPending}
            onCheckedChange={(on) => save.mutate({ read_receipts: on })}
          />
        </div>
        <div className="flex items-start justify-between gap-4 font-sans">
          <span className="flex flex-col">
            <span className="text-body font-bold text-ink">Online and last seen</span>
            <span className="text-body-sm text-muted">
              Show people when you’re online, or when you were last here.
            </span>
          </span>
          <Switch
            label="Online and last seen"
            checked={prefs.last_seen}
            disabled={save.isPending}
            onCheckedChange={(on) => save.mutate({ last_seen: on })}
          />
        </div>
      </Section>
      <Section
        id="chat-quiet"
        title="Quiet hours"
        description="Chat messages don’t buzz your phone or send SMS and email during these hours. They’re still waiting in the app. Messages from the school office still come through."
      >
        <div className="flex items-start justify-between gap-4 font-sans">
          <span className="text-body font-bold text-ink">Quiet hours</span>
          <Switch
            label="Quiet hours"
            checked={prefs.quiet_hours}
            disabled={save.isPending}
            onCheckedChange={(on) => save.mutate({ quiet_hours: on })}
          />
        </div>
        {prefs.quiet_hours && (
          <form
            className="flex flex-wrap items-end gap-4 font-sans"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate(
                { quiet_start: start, quiet_end: end },
                { onSuccess: () => setHours(null) },
              );
            }}
          >
            <label className="flex flex-col gap-1.5 text-body-sm font-bold text-ink">
              From
              <input
                type="time"
                required
                value={start}
                onChange={(event) => setHours({ start: event.target.value, end })}
                className="min-h-12 rounded-lg border border-field bg-surface-raised px-3 text-body font-normal"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-body-sm font-bold text-ink">
              Until
              <input
                type="time"
                required
                value={end}
                onChange={(event) => setHours({ start, end: event.target.value })}
                className="min-h-12 rounded-lg border border-field bg-surface-raised px-3 text-body font-normal"
              />
            </label>
            <Button type="submit" disabled={!changedHours} loading={save.isPending}>
              Save hours
            </Button>
          </form>
        )}
      </Section>
    </div>
  );
}
