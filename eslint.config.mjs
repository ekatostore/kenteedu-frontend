import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

/**
 * One ESLint config for the whole repository: both Next.js apps and the shared packages.
 * Run from the root: `bun run lint`.
 */
export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,

  // Tell the Next.js rules where each app lives (they look for app/ and pages/ folders).
  {
    settings: {
      next: { rootDir: ["apps/web/", "apps/console/"] },
    },
  },

  // eslint-config-next already registers the jsx-a11y plugin, so we only
  // raise its rules to the strict preset rather than registering it twice.
  {
    files: ["**/*.{jsx,tsx}"],
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      // A <label> wrapping our own field components (they render the <input>) is associated.
      "jsx-a11y/label-has-associated-control": [
        "error",
        {
          controlComponents: ["Input", "NativeSelect", "Textarea", "PasswordInput", "Checkbox"],
          assert: "either",
          depth: 3,
        },
      ],
    },
  },

  {
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always", { null: "ignore" }],
    },
  },

  // The shared packages are used by both apps: they mustn't reach into either app.
  {
    files: ["packages/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "@repo/web", "@repo/console"],
              message: "Shared packages can't import app code.",
            },
          ],
        },
      ],
    },
  },

  // Must come last: turns off rules that conflict with Prettier.
  prettier,

  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/coverage/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/.lighthouseci/**",
    "**/next-env.d.ts",
  ]),
]);
