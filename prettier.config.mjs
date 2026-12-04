/** @type {import("prettier").Config & import("prettier-plugin-tailwindcss").PluginOptions} */
const config = {
  printWidth: 100,
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  plugins: ["prettier-plugin-tailwindcss"],
  // Tailwind v4: the plugin reads tokens and custom utilities from a CSS entry point. Both apps
  // share them from packages/ui, whose prettier.css imports them by relative path (an app's
  // globals.css imports "@repo/ui/…", which the plugin can't always resolve).
  tailwindStylesheet: "./packages/ui/src/styles/prettier.css",
  tailwindFunctions: ["cn", "cva"],
};

export default config;
