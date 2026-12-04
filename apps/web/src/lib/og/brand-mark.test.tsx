// @vitest-environment node
import { isValidElement, type CSSProperties, type ReactElement } from "react";
import { describe, expect, it } from "vitest";

import { BrandMark } from "./brand-mark";

/**
 * The image renderer behind icons and share cards (next/og) crashes the build on a style
 * value of `undefined` ("Cannot read properties of undefined (reading 'split')").
 */
function styleOf(element: unknown): CSSProperties {
  expect(isValidElement(element)).toBe(true);
  return (element as ReactElement<{ style: CSSProperties }>).props.style;
}

describe("BrandMark", () => {
  it("passes no undefined style values when no font is given", () => {
    const style = styleOf(BrandMark({ size: 32, radius: 7 }));
    for (const [key, value] of Object.entries(style)) {
      expect(value, key).not.toBeUndefined();
    }
    expect(style).not.toHaveProperty("fontFamily");
  });

  it("uses the font when one is given", () => {
    expect(styleOf(BrandMark({ size: 64, radius: 14, fontFamily: '"Raleway"' }))).toMatchObject({
      fontFamily: '"Raleway"',
    });
  });
});
