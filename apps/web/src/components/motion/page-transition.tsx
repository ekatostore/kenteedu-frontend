"use client";

import * as m from "motion/react-m";
import { useEffect, useState, type ReactNode } from "react";

import { distance, duration, ease } from "@/config/motion";

let hasHydrated = false;

export function PageTransition({ children }: { children: ReactNode }) {
  const [animateIn] = useState(() => hasHydrated);

  useEffect(() => {
    hasHydrated = true;
  }, []);

  return (
    <m.div
      className="flex flex-1 flex-col"
      initial={animateIn ? { opacity: 0, y: distance.page } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.page, ease: ease.out }}
    >
      {children}
    </m.div>
  );
}
