"use client";

import { Alert } from "@repo/ui/alert";
import { Avatar } from "@repo/ui/avatar";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { useRef } from "react";
import { z } from "zod";

import { api, buildUrl, FALLBACK_ERROR } from "@/lib/api";
import { postForm } from "@/lib/upload";

import { PHOTO_ACCEPT, photoProblem } from "./photos";

/** A person's photo in a circle, or their initials when there's none. Decorative: the name
 * is always written next to it. */
export function PhotoAvatar({
  name,
  colorKey,
  src,
  size = "md",
  className,
}: {
  name: string;
  colorKey?: string;
  /** The API's address for the photo ("" or undefined: initials). */
  src?: string | null;
  size?: "sm" | "md";
  className?: string;
}) {
  if (!src) return <Avatar name={name} colorKey={colorKey} size={size} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the photo is served by the API
    <img
      src={src.startsWith("/api/") ? src : String(buildUrl(src))}
      alt=""
      aria-hidden="true"
      loading="lazy"
      className={cn(
        "shrink-0 rounded-full bg-surface-subtle object-cover",
        size === "sm" ? "size-8" : "size-10",
        className,
      )}
    />
  );
}

/** "Change photo" and "Remove" under a profile's photo, for people who can edit it.
 * kind: "students" or "staff". Every list and profile is refreshed afterwards. */
export function PhotoControls({
  kind,
  id,
  hasPhoto,
}: {
  kind: "students" | "staff";
  id: string;
  hasPhoto: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const after = () => void client.invalidateQueries({ queryKey: ["school", kind] });
  const upload = useMutation({
    mutationFn: (file: File) => {
      const problem = photoProblem(file);
      if (problem) return Promise.reject(new Error(problem));
      const form = new FormData();
      form.set("file", file);
      return postForm(`v1/${kind}/${id}/photo/`, form, z.object({ photo: z.string() }));
    },
    onSuccess: after,
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`v1/${kind}/${id}/photo/`),
    onSuccess: after,
  });
  const failure = upload.error ?? remove.error;
  return (
    <div className="flex flex-col items-start gap-2">
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload.mutate(file);
          event.target.value = "";
        }}
      />
      <span className="flex flex-wrap gap-1">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          loading={upload.isPending}
          loadingText="Uploading…"
          onClick={() => input.current?.click()}
        >
          <Camera aria-hidden="true" /> {hasPhoto ? "Change photo" : "Add photo"}
        </Button>
        {hasPhoto && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            loading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            <Trash2 aria-hidden="true" />
            <span className="sr-only">Remove photo</span>
          </Button>
        )}
      </span>
      {failure && (
        <Alert tone="danger" role="alert" className="max-w-xs">
          {failure.message || FALLBACK_ERROR}
        </Alert>
      )}
    </div>
  );
}
