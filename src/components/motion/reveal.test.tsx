import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Reveal } from "./reveal";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

let trigger: Callback = () => {};
let created = 0;

class FakeIntersectionObserver {
  constructor(callback: Callback) {
    created += 1;
    trigger = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function entry(isIntersecting: boolean, top = 900): Partial<IntersectionObserverEntry> {
  return { isIntersecting, boundingClientRect: { top } as DOMRectReadOnly };
}

function renderReveal() {
  render(
    <Reveal as="ul" stagger>
      <li>One</li>
      <li>Two</li>
    </Reveal>,
  );
  return screen.getByRole("list");
}

describe("Reveal", () => {
  beforeEach(() => {
    created = 0;
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is visible in the server HTML: nothing is hidden before the first check", () => {
    const list = renderReveal();
    expect(list).not.toHaveAttribute("data-reveal");
    expect(list).toHaveAttribute("data-reveal-stagger");
  });

  it("leaves content alone when it is already on screen", () => {
    const list = renderReveal();
    act(() => trigger([entry(true, 200)]));
    expect(list).not.toHaveAttribute("data-reveal");
  });

  it("hides content below the fold, then reveals it when it scrolls into view", () => {
    const list = renderReveal();
    act(() => trigger([entry(false)]));
    expect(list).toHaveAttribute("data-reveal", "hidden");
    act(() => trigger([entry(true, 400)]));
    expect(list).toHaveAttribute("data-reveal", "shown");
  });

  it("never hides content the reader has already scrolled past", () => {
    const list = renderReveal();
    act(() => trigger([entry(false, -500)]));
    expect(list).not.toHaveAttribute("data-reveal");
  });

  it("does nothing when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const list = renderReveal();
    expect(created).toBe(0);
    expect(list).not.toHaveAttribute("data-reveal");
  });
});
