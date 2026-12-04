import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    testTimeout: 15_000,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    env: {
      NEXT_PUBLIC_APP_ENV: "test",
      NEXT_PUBLIC_TENANT_ROOT_DOMAIN: "localhost",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    },
  },
});
