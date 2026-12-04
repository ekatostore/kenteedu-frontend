import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return import("./env");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("env", () => {
  it("lets NEXT_PUBLIC_APP_ENV override Vercel and NODE_ENV", async () => {
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "test");
    const { env, isProduction } = await loadEnv();
    expect(env.NEXT_PUBLIC_APP_ENV).toBe("test");
    expect(isProduction).toBe(false);
  });

  it("uses Vercel's environment name when no override is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "preview");
    const { env } = await loadEnv();
    expect(env.NEXT_PUBLIC_APP_ENV).toBe("preview");
  });

  it("fails fast on an unknown environment name", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    await expect(loadEnv()).rejects.toThrow(/Invalid environment variables/);
  });
});
