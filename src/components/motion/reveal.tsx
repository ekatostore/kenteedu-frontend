"use client";

import { useEffect, useRef, type ReactNode } from "react";

type RevealTag = "div" | "ul" | "ol";

export interface RevealProps {
  children: ReactNode;
  /** Element to render. Use "ul"/"ol" with `stagger` to reveal list items one after another. */
  as?: RevealTag;
  /** Reveal direct children in sequence instead of the element as a whole. */
  stagger?: boolean;
  className?: string;
  id?: string;
}

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Fades content up as it scrolls into view (styles in globals.css, under "Reveal").
 *
 * Content is never hidden in the server HTML: after the page loads, only elements that are
 * still below the fold are hidden, then revealed when they arrive. So the page reads fine
 * without JavaScript, nothing visible flickers, and printing or find-in-page still work.
 * Skipped entirely when the user prefers reduced motion.
 */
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
          // Already on screen, or scrolled past (anchor link, restored scroll): leave it be.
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

  // One ref type for every tag; the DOM element is whichever tag was asked for.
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
