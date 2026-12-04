"use client";

import { useEffect, useState } from "react";

const SEARCH_DELAY_MS = 300;

/**
 * A search box whose text lives in the address (?q=…): it updates the address a moment after
 * typing stops, and follows the address when Back or Forward changes it.
 */
export function useSearchBox(value: string, apply: (q: string) => void) {
  const [q, setQ] = useState(value);
  const [synced, setSynced] = useState(value);
  const [pushed, setPushed] = useState(value);
  // Back/forward changed the address: show what it says (unless it's what we just sent).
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
