"use client";

import { useEffect, useState } from "react";

export type ScrollDirection = "up" | "down";

export interface ScrollState {
  direction: ScrollDirection;
  /** True while the page is scrolled less than `topOffset` pixels. */
  isAtTop: boolean;
}

interface Options {
  /** Ignore movements smaller than this (px) so tiny jitters don't toggle the header. */
  threshold?: number;
  topOffset?: number;
}

/**
 * Tracks scroll direction with one passive listener, batched to one update per frame.
 * Only re-renders when the direction or the at-top state actually changes.
 */
export function useScrollDirection({ threshold = 8, topOffset = 64 }: Options = {}): ScrollState {
  const [state, setState] = useState<ScrollState>({ direction: "up", isAtTop: true });

  useEffect(() => {
    let lastY = Math.max(window.scrollY, 0);
    let direction: ScrollDirection = "up";
    let frame = 0;

    const update = () => {
      frame = 0;
      // iOS rubber-band scrolling can report negative values.
      const y = Math.max(window.scrollY, 0);
      const delta = y - lastY;

      if (Math.abs(delta) >= threshold) {
        direction = delta > 0 ? "down" : "up";
        lastY = y;
      }

      const isAtTop = y <= topOffset;
      setState((previous) =>
        previous.direction === direction && previous.isAtTop === isAtTop
          ? previous
          : { direction, isAtTop },
      );
    };

    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    // Sync with the restored scroll position (e.g. after a reload or Back).
    frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [threshold, topOffset]);

  return state;
}
