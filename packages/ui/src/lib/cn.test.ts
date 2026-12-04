// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { cn, typeScale } from "./cn";

describe("cn", () => {
  it("keeps a text colour next to a custom text size", () => {
    // The bug: `text-body` was read as a colour and removed `text-brand-foreground`.
    expect(cn("bg-brand text-brand-foreground", "min-h-12 text-body")).toBe(
      "bg-brand text-brand-foreground min-h-12 text-body",
    );
    expect(cn("text-accent-foreground", "text-label")).toBe("text-accent-foreground text-label");
  });

  it("still lets a later size or colour win", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
    expect(cn("text-ink", "text-white")).toBe("text-white");
  });

  it("knows every --text-* size in tokens.css", () => {
    const tokens = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");
    const sizes = [...tokens.matchAll(/^\s*--text-([a-z0-9]+(?:-[a-z0-9]+)*):/gm)].map(
      (match) => match[1],
    );
    expect([...typeScale].sort()).toEqual([...new Set(sizes)].sort());
  });
});
