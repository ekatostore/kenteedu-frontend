"use client";

import { cn } from "../lib/cn";

export interface EmailPreviewProps {
  /** The email as the API draws it (backend apps/newsletters/identity.py). */
  html: string | undefined;
  from: string;
  subject: string;
  preheader?: string;
  loading?: boolean;
  /** "desktop" (600 px, scaled to fit) or "phone" (375 px). */
  width?: "desktop" | "phone";
  className?: string;
}

/** An email inbox's view of a newsletter: the envelope lines, then the email itself in a
 * sandboxed frame (no scripts, no links followed from the preview). */
export function EmailPreview({
  html,
  from,
  subject,
  preheader,
  loading,
  width = "desktop",
  className,
}: EmailPreviewProps) {
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised",
        className,
      )}
    >
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-line px-4 py-3 font-sans text-body-sm">
        <dt className="text-muted">From</dt>
        <dd className="truncate text-ink">{from || "—"}</dd>
        <dt className="text-muted">Subject</dt>
        <dd className="truncate font-bold text-ink">{subject.trim() || "No subject yet"}</dd>
        {preheader?.trim() && (
          <>
            <dt className="text-muted">Preview</dt>
            <dd className="truncate text-ink-soft">{preheader}</dd>
          </>
        )}
      </dl>
      <div className="relative bg-[#FBF6EA]">
        {loading && (
          <p
            role="status"
            className="absolute end-3 top-3 rounded-full bg-surface-raised px-3 py-1 font-sans text-caption text-muted shadow-sm"
          >
            Updating…
          </p>
        )}
        <iframe
          title="Email preview"
          sandbox=""
          srcDoc={html ?? ""}
          className={cn(
            "mx-auto block h-[42rem] w-full border-0",
            width === "phone" ? "max-w-[375px]" : "max-w-[640px]",
          )}
        />
      </div>
    </div>
  );
}
