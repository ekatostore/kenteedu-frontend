"use client";

import { useEffect, useState } from "react";

const SEARCH_DELAY_MS = 300;

export function useSearchBox(value: string, apply: (q: string) => void) {
  const [q, setQ] = useState(value);
  const [synced, setSynced] = useState(value);
  const [pushed, setPushed] = useState(value);
  if (value !== synced) {
    setSynced(value);
    if (value !== pushed) setQ(value);
  }
  useEffect(() => {
    if (q.trim() === value.trim()) return;
    const timer = window.setTimeout(() => {
      setPushed(q.trim());
      apply(q);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [q, value, apply]);
  return [q, setQ] as const;
}
