import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Resolves the "@/…" alias from tsconfig.json (built into Vite; no plugin needed).
  resolve: { tsconfigPaths: true },
  test: {
    // Form tests drive many fields; allow for slower machines and CI runners.
    testTimeout: 15_000,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    env: {
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      NEXT_PUBLIC_API_URL: "http://localhost:8000/api",
      NEXT_PUBLIC_TENANT_ROOT_DOMAIN: "localhost:3000",
    },
  },
});
