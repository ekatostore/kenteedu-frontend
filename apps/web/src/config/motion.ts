export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const duration = {
  fast: 0.15,
  base: 0.24,
  page: 0.18,
  reveal: 0.45,
} as const;

export const distance = {
  page: 8,
  reveal: 16,
  parallax: 40,
} as const;

export const stagger = 0.06;
