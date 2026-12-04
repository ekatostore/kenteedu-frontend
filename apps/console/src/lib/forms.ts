import { ApiError } from "@repo/api";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export const FALLBACK_ERROR = "Something went wrong. Please try again.";

/**
 * Put the API's field errors ({"code": ["That code isn’t right."]}) on the matching
 * fields. Returns the message for the top of the form: the API's detail when nothing
 * matched a field, otherwise null.
 */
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
