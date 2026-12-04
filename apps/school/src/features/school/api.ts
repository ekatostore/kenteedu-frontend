"use client";

import { ApiError } from "@repo/api";
import { useQuery } from "@tanstack/react-query";

import { fetchSchoolBrand } from "@/features/auth/api";

export const brandQueryKey = ["school", "brand"] as const;

/** The school behind this address, for the sign-in screens and the sidebar. */
export function useSchoolBrand() {
  return useQuery({
    queryKey: brandQueryKey,
    queryFn: ({ signal }) => fetchSchoolBrand(signal),
    staleTime: 10 * 60_000,
    retry: false,
  });
}

/**
 * The API refuses a whole school before anything else (backend apps/tenancy/middleware.py):
 * no school at this address, still being set up, suspended, or being updated.
 */
export type Unavailable = "not_found" | "setting_up" | "suspended" | "updating";

export function unavailableReason(error: unknown): Unavailable | null {
  if (!(error instanceof ApiError)) return null;
  switch (error.code) {
    case "school_not_found":
      return "not_found";
    case "school_setting_up":
      return "setting_up";
    case "school_suspended":
      return "suspended";
    case "school_updating":
      return "updating";
    default:
      return null;
  }
}
