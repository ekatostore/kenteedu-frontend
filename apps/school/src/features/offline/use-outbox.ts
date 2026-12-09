"use client";

import { useEffect, useState } from "react";

import type { OutboxItem } from "./outbox";
import { items, subscribe } from "./store";

export function useOutbox(): { items: OutboxItem[]; loaded: boolean } {
  const [state, setState] = useState<{ items: OutboxItem[]; loaded: boolean }>({
    items: [],
    loaded: false,
  });

  useEffect(() => {
    let live = true;
    const load = () =>
      void items().then((found) => {
        if (live) setState({ items: found, loaded: true });
      });
    load();
    const stop = subscribe(load);
    return () => {
      live = false;
      stop();
    };
  }, []);

  return state;
}

export function usePending(key: string): OutboxItem | undefined {
  return useOutbox().items.find((item) => item.key === key);
}
