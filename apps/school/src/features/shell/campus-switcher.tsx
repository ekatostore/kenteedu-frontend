"use client";

import { NativeSelect } from "@repo/ui/native-select";
import { useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";

import { useSession } from "@/features/auth/session";

/** The cookie the API reads on every request (apps/campuses/services.py). */
export const CAMPUS_COOKIE = "campus";

function remember(id: string) {
  const expires = id ? "max-age=31536000" : "max-age=0";
  document.cookie = `${CAMPUS_COOKIE}=${encodeURIComponent(id)}; path=/; ${expires}; samesite=lax`;
}

/** Multi-Campus: which campus the whole app shows (04/01's "campus switcher"). Every list,
 * figure and report follows it, because the API reads the cookie on each request. */
export function CampusSwitcher() {
  const { account } = useSession();
  const client = useQueryClient();
  const campuses = account.campuses;
  if (!campuses || campuses.choices.length === 0) return null;
  const only = campuses.limited && campuses.choices.length === 1 ? campuses.choices[0] : null;
  if (only) {
    return (
      <p className="hidden min-h-11 items-center gap-2 rounded-lg border border-field px-3 font-sans text-body-sm lg:flex">
        <MapPin aria-hidden="true" className="size-4 text-muted" />
        <span className="font-bold text-ink">{only.name}</span>
      </p>
    );
  }
  return (
    <label className="relative hidden items-center lg:flex">
      <span className="sr-only">Campus</span>
      <MapPin
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted"
      />
      <NativeSelect
        className="min-h-11 w-auto min-w-44 pl-9"
        value={campuses.current}
        onChange={(event) => {
          remember(event.target.value);
          void client.invalidateQueries({ queryKey: [] });
        }}
      >
        <option value="">{campuses.limited ? "All my campuses" : "All campuses"}</option>
        {campuses.choices.map((campus) => (
          <option key={campus.id} value={campus.id}>
            {campus.name}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}
