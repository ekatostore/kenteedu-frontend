/**
 * Runs on `git commit` (.husky/pre-commit) for the staged files only.
 *
 * No type check here: lint-staged splits a big commit into chunks and ran the whole-repo
 * `tsc` once per chunk, all at the same time, which ran Windows out of memory. The type
 * check runs once on `git push` (.husky/pre-push) and in CI instead.
 *
 * @type {import("lint-staged").Configuration}
 */
const config = {
  "*.{ts,tsx,mts,mjs,js}": ["eslint --fix --max-warnings=0", "prettier --write"],
  "*.{css,json,md,yml,yaml}": ["prettier --write"],
};

export default config;
