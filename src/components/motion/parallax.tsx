"use client";

import { useReducedMotion, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useRef, type ReactNode } from "react";

import { distance as distances } from "@/config/motion";

export interface ParallaxProps {
  children: ReactNode;
  /** How far (px) the content drifts up while the page scrolls past it. */
  distance?: number;
  className?: string;
}

/**
 * Lets decorative content drift up slightly slower than the page as you scroll, for depth.
 * Starts at rest (no jump when the page loads) and stays still with reduced motion.
 */
export function Parallax({ children, distance = distances.parallax, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  return (
    <m.div ref={ref} className={className} style={reduceMotion ? undefined : { y }}>
      {children}
    </m.div>
  );
}
