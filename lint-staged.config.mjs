/** @type {import("lint-staged").Configuration} */
const config = {
  "*.{ts,tsx,mts,mjs,js}": ["eslint --fix --max-warnings=0", "prettier --write"],
  "*.{css,json,md,yml,yaml}": ["prettier --write"],
  // Type-check every workspace once (tsc can't check individual files with tsconfig paths).
  "*.{ts,tsx,mts}": () => "bun run typecheck",
};

export default config;
