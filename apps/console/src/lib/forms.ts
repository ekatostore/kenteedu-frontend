import { ApiError } from "@repo/api";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export const FALLBACK_ERROR = "Something went wrong. Please try again.";

export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError)) return FALLBACK_ERROR;
  let matched = false;
  for (const field of fields) {
    const message = error.fieldErrors[field]?.[0];
    if (message) {
      setError(field, { type: "server", message }, { shouldFocus: !matched });
      matched = true;
    }
  }
  return matched ? null : error.message || FALLBACK_ERROR;
}
