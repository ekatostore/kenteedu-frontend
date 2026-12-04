/**
 * Motion tokens for JavaScript animations (Motion).
 * CSS transitions use the matching custom properties in packages/ui/src/styles/tokens.css.
 *
 * Rules: animate transform and opacity only; nothing longer than 0.5s;
 * never delay reading or navigation. Reduced motion is handled by MotionConfig.
 */

/** Same curves as --ease-out and --ease-in-out. */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

/** Seconds. */
export const duration = {
  fast: 0.15,
  base: 0.24,
  page: 0.18,
  reveal: 0.45,
} as const;

/** Pixels. */
export const distance = {
  page: 8,
  reveal: 16,
  parallax: 40,
} as const;

/** Delay between staggered children, in seconds. */
export const stagger = 0.06;
