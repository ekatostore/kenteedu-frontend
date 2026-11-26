"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import type { ReactNode } from "react";

import { duration, ease } from "@/config/motion";

/**
 * Loads Motion's animation features once (LazyMotion keeps the bundle small: components use
 * `m.*`, not `motion.*` — `strict` makes a stray `motion.*` throw in development) and applies
 * the user's reduced-motion setting: transforms are switched off, opacity fades stay.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: duration.base, ease: ease.out }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
