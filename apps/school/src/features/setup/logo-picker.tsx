"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { useSchoolBrand } from "@/features/school/api";
import { SchoolMark } from "@/features/school/school-mark";
import { FALLBACK_ERROR } from "@/lib/api";

import { useRemoveLogo, useUploadLogo } from "./api";
import { logoProblem } from "./profile-form";

/**
 * The school's crest (03/03, 09/02): upload a square PNG or an SVG, or remove it. Saves at
 * once; the sidebar and sign-in pages follow.
 */
export function LogoPicker({ disabled = false }: { disabled?: boolean }) {
  const school = useSchoolBrand();
  const upload = useUploadLogo();
  const remove = useRemoveLogo();
  const [problem, setProblem] = useState<string | null>(null);
  const name = school.data?.name ?? "School";

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const found = logoProblem(file);
    setProblem(found);
    if (found) return;
    upload.mutate(file, {
      onError: (failure) =>
        setProblem(
          failure instanceof ApiError
            ? (failure.fieldErrors.logo?.[0] ?? failure.message)
            : FALLBACK_ERROR,
        ),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <SchoolMark
          name={name}
          initial={school.data?.initial}
          logoUrl={school.data?.logo_url}
          size="lg"
          className="size-24 text-display-xl"
        />
        <div className="flex flex-1 flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-accent-line bg-surface-subtle p-4">
          <div className="flex items-center gap-3 font-sans">
            <span
              aria-hidden="true"
              className="flex size-11 items-center justify-center rounded-lg bg-surface-sunken text-ink-soft"
            >
              <Upload className="size-5" />
            </span>
            <div>
              <p className="text-body-sm font-bold text-ink">
                {school.data?.logo_url
                  ? "Replace your crest or logo"
                  : "Upload your school crest or logo"}
              </p>
              <p className="text-caption text-muted">
                Square PNG or SVG, at least 512 × 512 px, up to 1 MB
              </p>
            </div>
          </div>
          {!disabled && (
            <div className="flex flex-wrap gap-2">
              <label
                htmlFor="logo-file"
                className="hover-tint inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success"
              >
                {upload.isPending ? "Uploading…" : "Browse files"}
                <input
                  id="logo-file"
                  type="file"
                  accept="image/png,image/svg+xml,.png,.svg"
                  className="sr-only"
                  disabled={upload.isPending}
                  onChange={choose}
                />
              </label>
              {school.data?.logo_url && (
                <Button
                  variant="ghost"
                  className="text-danger"
                  loading={remove.isPending}
                  loadingText="Removing…"
                  onClick={() => remove.mutate()}
                >
                  Remove logo
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
      <div role="status" className={upload.isSuccess && !problem ? "" : "sr-only"}>
        {upload.isSuccess && !problem && <Alert tone="success">Logo uploaded.</Alert>}
      </div>
      {(problem || remove.isError) && (
        <Alert tone="danger" role="alert">
          {problem ?? remove.error?.message}
        </Alert>
      )}
    </div>
  );
}
