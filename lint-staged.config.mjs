const config = {
  "*.{ts,tsx,mts,mjs,js}": ["eslint --fix --max-warnings=0", "prettier --write"],
  "*.{css,json,md,yml,yaml}": ["prettier --write"],
};

export default config;
