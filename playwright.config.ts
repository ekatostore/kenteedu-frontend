import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  ...(isCI ? { workers: 2 } : {}),
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Most of our users browse on Android phones.
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      // These tests set their own screen sizes, so one run (desktop) is enough.
      testIgnore: ["**/responsive.spec.ts"],
    },
    // The whole suite again with "reduce motion" switched on: nothing may depend on animation.
    {
      name: "reduced-motion",
      use: { ...devices["Desktop Chrome"], reducedMotion: "reduce" },
      // The axe scans already run with reduced motion; screen sizes are covered by desktop.
      testIgnore: ["**/a11y.spec.ts", "**/responsive.spec.ts"],
    },
  ],
  webServer: {
    // CI runs `bun run build` in an earlier step and tests the production server.
    command: isCI ? `bun run start --port ${PORT}` : `bun run dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
