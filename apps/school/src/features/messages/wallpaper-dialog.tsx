"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { useConfirm } from "@repo/ui/confirm";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, ImagePlus } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import {
  useChatPreferences,
  useConversationSettings,
  useRemoveWallpaperPhoto,
  useSaveChatPreferences,
  useUploadWallpaperPhoto,
  type ChatPreference,
  type Conversation,
} from "./api";
import {
  DIM_MAX,
  PHOTO,
  WALLPAPERS,
  effectiveWallpaper,
  findWallpaper,
  wallpaperStyle,
} from "./wallpapers";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const problemOf = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

export type WallpaperScope = { kind: "chat"; conversation: Conversation } | { kind: "all" };

export function WallpaperPreview({
  style,
  className,
}: {
  style: CSSProperties;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "flex flex-col gap-2 overflow-hidden rounded-2xl border border-line p-4 font-sans text-body-sm",
        className,
      )}
    >
      <p className="self-center rounded-full bg-surface-raised px-3 py-1 text-caption text-ink-soft shadow-sm">
        Today
      </p>
      <p className="max-w-[80%] self-start rounded-2xl border border-line bg-surface-raised px-3 py-2 text-ink">
        Good morning! Is the PTA meeting still on Friday?
      </p>
      <p className="max-w-[80%] self-end rounded-2xl bg-brand px-3 py-2 text-on-dark">
        Yes, 4 pm in the main hall.
      </p>
    </div>
  );
}

export function Swatch({
  name,
  value,
  checked,
  onChoose,
  label,
  style,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChoose: (value: string) => void;
  label: string;
  style: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <label className="group relative flex cursor-pointer flex-col items-center gap-1.5 font-sans text-caption text-ink-soft">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChoose(value)}
        className="peer sr-only"
      />
      <span
        style={style}
        className={cn(
          "relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl border border-line shadow-sm transition-shadow",
          "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-success",
          checked
            ? "ring-3 ring-success ring-offset-2 ring-offset-surface-raised"
            : "group-hover:shadow-md",
        )}
      >
        {children}
        {checked && (
          <span className="shadow absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-full bg-success text-white">
            <Check aria-hidden="true" className="size-4" />
          </span>
        )}
      </span>
      <span className={cn("text-center", checked && "font-bold text-ink")}>{label}</span>
    </label>
  );
}

function Picker({
  scope,
  prefs,
  onDone,
}: {
  scope: WallpaperScope;
  prefs: ChatPreference;
  onDone: () => void;
}) {
  const name = useId();
  const confirm = useConfirm();
  const file = useRef<HTMLInputElement>(null);
  const savePrefs = useSaveChatPreferences();
  const chatSettings = useConversationSettings(scope.kind === "chat" ? scope.conversation.id : "");
  const upload = useUploadWallpaperPhoto();
  const removePhoto = useRemoveWallpaperPhoto();
  const start = scope.kind === "chat" ? scope.conversation.wallpaper : prefs.wallpaper;
  const [chosen, setChosen] = useState(start);
  const [dim, setDim] = useState(prefs.wallpaper_dim);
  const [tooBig, setTooBig] = useState(false);

  const photo = prefs.wallpaper_photo?.url ?? null;
  const hasPhoto = photo !== null;
  const fallback =
    scope.kind === "chat"
      ? effectiveWallpaper("", prefs.wallpaper, prefs.school_wallpaper, hasPhoto)
      : effectiveWallpaper("", "", prefs.school_wallpaper, false);
  const shown = chosen === "" || (chosen === PHOTO && !hasPhoto) ? fallback : chosen;
  const style = (key: string, withDim = true) =>
    wallpaperStyle(key, { dim: withDim ? dim : 0, photo });
  const fallbackLabel =
    scope.kind === "chat"
      ? `Same as my other chats (${findWallpaper(fallback)?.label ?? "your photo"})`
      : `The school’s choice (${findWallpaper(fallback)?.label ?? "School doodles"})`;

  const saving = savePrefs.isPending || chatSettings.isPending;
  const failure = savePrefs.error ?? chatSettings.error ?? upload.error ?? removePhoto.error;
  const changed = chosen !== start || dim !== prefs.wallpaper_dim;

  async function save() {
    try {
      if (scope.kind === "chat") {
        if (chosen !== start) await chatSettings.mutateAsync({ wallpaper: chosen });
        if (dim !== prefs.wallpaper_dim) await savePrefs.mutateAsync({ wallpaper_dim: dim });
      } else {
        await savePrefs.mutateAsync({ wallpaper: chosen, wallpaper_dim: dim });
      }
      onDone();
    } catch {}
  }

  function choosePhoto(picked: File | undefined) {
    setTooBig(false);
    if (!picked) return;
    if (picked.size > MAX_PHOTO_BYTES) {
      setTooBig(true);
      return;
    }
    upload.mutate(picked, { onSuccess: () => setChosen(PHOTO) });
  }

  async function onRemovePhoto() {
    const sure = await confirm({
      title: "Remove your photo?",
      description: "Chats that show it go back to your default wallpaper.",
      confirmLabel: "Remove photo",
    });
    if (!sure) return;
    removePhoto.mutate(undefined, {
      onSuccess: () => {
        if (chosen === PHOTO) setChosen("");
      },
    });
  }

  const group = (title: string, children: ReactNode) => (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-sans text-body-sm font-bold text-ink">{title}</legend>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{children}</div>
    </fieldset>
  );
  const tile = (key: string) => {
    const found = findWallpaper(key)!;
    return (
      <Swatch
        key={key}
        name={name}
        value={key}
        checked={chosen === key}
        onChoose={setChosen}
        label={found.label}
        style={style(key, false)}
      />
    );
  };

  return (
    <>
      <DialogBody>
        {(failure || tooBig) && (
          <Alert tone="danger" role="alert">
            {tooBig ? "Photos can be up to 10 MB." : problemOf(failure)}
          </Alert>
        )}
        <div className="grid gap-6 md:grid-cols-[minmax(0,15rem)_1fr]">
          <div className="flex flex-col gap-4 md:sticky md:top-0 md:self-start">
            <WallpaperPreview style={style(shown)} className="min-h-64" />
            <label className="flex flex-col gap-2 font-sans text-body-sm font-bold text-ink">
              <span className="flex items-center justify-between">
                Darken the wallpaper
                <span className="font-normal text-muted">{dim}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={DIM_MAX}
                step={5}
                value={dim}
                onChange={(event) => setDim(Number(event.target.value))}
                className="accent-[var(--color-success)]"
              />
              <span className="text-caption font-normal text-muted">
                Helps messages stand out on a busy photo. It applies to all your chats.
              </span>
            </label>
          </div>
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              <Swatch
                name={name}
                value=""
                checked={chosen === ""}
                onChoose={setChosen}
                label={fallbackLabel}
                style={style(fallback, false)}
              />
            </div>
            {group(
              "Patterns",
              WALLPAPERS.filter((w) => w.kind === "pattern").map((w) => tile(w.key)),
            )}
            {group(
              "Colours",
              WALLPAPERS.filter((w) => w.kind === "colour").map((w) => tile(w.key)),
            )}
            <fieldset className="relative flex flex-col gap-3">
              <legend className="mb-3 font-sans text-body-sm font-bold text-ink">Your photo</legend>
              <input
                ref={file}
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => {
                  choosePhoto(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {hasPhoto && (
                  <Swatch
                    name={name}
                    value={PHOTO}
                    checked={chosen === PHOTO}
                    onChoose={setChosen}
                    label="Your photo"
                    style={wallpaperStyle(PHOTO, { photo })}
                  />
                )}
                <button
                  type="button"
                  onClick={() => file.current?.click()}
                  disabled={upload.isPending}
                  className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-field bg-surface-subtle px-2 text-center font-sans text-caption font-bold text-ink-soft hover:bg-surface-sunken focus-visible:outline-3 focus-visible:outline-success disabled:opacity-60"
                >
                  <ImagePlus aria-hidden="true" className="size-6" />
                  {upload.isPending ? "Uploading…" : hasPhoto ? "Change photo" : "Choose a photo"}
                </button>
              </div>
              <p className="font-sans text-caption text-muted">
                JPEG or PNG up to 10 MB. Only you see it.
                {hasPhoto && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => void onRemovePhoto()}
                      className="font-bold text-danger underline underline-offset-2"
                    >
                      Remove photo
                    </button>
                  </>
                )}
              </p>
            </fieldset>
          </div>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button
          onClick={() => void save()}
          disabled={!changed || upload.isPending}
          loading={saving}
          loadingText="Saving…"
        >
          {scope.kind === "chat" ? "Set for this chat" : "Set for all chats"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function WallpaperDialog({
  scope,
  open,
  onOpenChange,
}: {
  scope: WallpaperScope;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const prefs = useChatPreferences(open);
  const [opened, setOpened] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpened(opened + 1);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={scope.kind === "chat" ? "Wallpaper for this chat" : "Chat wallpaper"}
        description={
          scope.kind === "chat"
            ? "Only you see it. Your other chats keep theirs."
            : "For all your chats that don’t have their own. Only you see it."
        }
      >
        {prefs.isPending ? (
          <DialogBody>
            <Skeleton className="h-96 rounded-2xl" />
          </DialogBody>
        ) : prefs.isError ? (
          <DialogBody>
            <Alert tone="danger" role="alert">
              {problemOf(prefs.error)}
            </Alert>
          </DialogBody>
        ) : (
          <Picker
            key={opened}
            scope={scope}
            prefs={prefs.data}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
