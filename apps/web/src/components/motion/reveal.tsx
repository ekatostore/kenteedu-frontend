"use client";

import { useEffect, useRef, type ReactNode } from "react";

type RevealTag = "div" | "ul" | "ol";

export interface RevealProps {
  children: ReactNode;
  as?: RevealTag;
  stagger?: boolean;
  className?: string;
  id?: string;
}

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Reveal({ children, as = "div", stagger = false, className, id }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) return;

    let decided = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!decided) {
          decided = true;
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            observer.disconnect();
            return;
          }
          element.dataset.reveal = "hidden";
          return;
        }
        if (entry.isIntersecting) {
          element.dataset.reveal = "shown";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const Tag = as as "div";
  return (
    <Tag
      ref={ref}
      id={id}
      data-reveal-root=""
      data-reveal-stagger={stagger ? "" : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
