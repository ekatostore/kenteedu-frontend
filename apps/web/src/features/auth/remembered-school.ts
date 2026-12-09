import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

import { regions } from "@/lib/ghana";
import { isSchoolSlug } from "@/lib/tenant";

import type { School } from "./api";

const STORAGE_KEY = "signin.last-school";
const CHANGE_EVENT = "signin:last-school-change";

const storedSchool = z.object({
  slug: z.string().refine(isSchoolSlug),
  name: z.string().min(1).max(120),
  town: z.string().max(80),
  region: z.enum(regions),
});

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): School | null {
  if (!raw) return null;
  try {
    const result = storedSchool.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function useRememberedSchool(): School | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => parse(raw), [raw]);
}

export function rememberSchool({ slug, name, town, region }: School): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ slug, name, town, region }));
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function forgetSchool(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
