import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest globals are disabled, so React Testing Library can't register this itself.
afterEach(() => {
  cleanup();
});

// jsdom has no matchMedia (and files marked `@vitest-environment node` have no window). Default to "no preference" for every query; tests that need a
// match (e.g. reduced motion) stub window.matchMedia themselves with vi.stubGlobal.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
