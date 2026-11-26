"use client";

import { useReducedMotion, useScroll, useSpring } from "motion/react";
import * as m from "motion/react-m";
import { useRef } from "react";

import { cn } from "@/lib/utils";

/**
 * A line that fills from left to right as it scrolls up the screen (from 85% to 35% of the
 * viewport height). Decorative. Shown full, without movement, when motion is reduced.
 */
export function ScrollProgressLine({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "start 35%"] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 32, restDelta: 0.001 });

  return (
    <m.span
      ref={ref}
      aria-hidden="true"
      className={cn("block h-full origin-left", className)}
      style={{ scaleX: reduceMotion ? 1 : scaleX }}
    />
  );
}
