import { describe, expect, it } from "vitest";

import {
  DEFAULT_WALLPAPER,
  WALLPAPERS,
  effectiveWallpaper,
  wallpaperStyle,
  wallpaperTone,
} from "./wallpapers";

describe("chat wallpapers", () => {
  it("matches the API's list (rules.WALLPAPERS)", () => {
    expect(WALLPAPERS.map((w) => w.key)).toEqual([
      "doodles",
      "kente",
      "waves",
      "dots",
      "sand",
      "mint",
      "sky",
      "lilac",
      "blush",
      "sage",
      "slate",
      "night",
      "plain",
    ]);
  });

  it("picks the chat's own, then mine, then the school's", () => {
    expect(effectiveWallpaper("", "", "kente", false)).toBe("kente");
    expect(effectiveWallpaper("", "sky", "kente", false)).toBe("sky");
    expect(effectiveWallpaper("mint", "sky", "kente", false)).toBe("mint");
    expect(effectiveWallpaper("photo", "sky", "kente", true)).toBe("photo");
    expect(effectiveWallpaper("photo", "sky", "kente", false)).toBe("sky");
    expect(effectiveWallpaper("retired", "", "also-retired", false)).toBe(DEFAULT_WALLPAPER);
  });

  it("draws patterns, colours and photos, with dimming on top", () => {
    const pattern = wallpaperStyle("doodles");
    expect(pattern.backgroundColor).toBe("#efe7d6");
    expect(String(pattern.backgroundImage)).toMatch(/^url\("data:image\/svg\+xml,/);

    expect(wallpaperStyle("sky")).toEqual({ backgroundColor: "#d9e8f5" });

    const dimmed = wallpaperStyle("sky", { dim: 30 });
    expect(dimmed.backgroundImage).toBe("linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3))");

    const photo = wallpaperStyle("photo", { photo: "/api/v1/x.jpg?v=1", dim: 90 });
    expect(photo.backgroundImage).toBe(
      'linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), url("/api/v1/x.jpg?v=1")',
    );
    expect(photo.backgroundSize).toBe("auto, cover");
  });

  it("knows when the words on the wallpaper need light text", () => {
    expect(wallpaperTone("doodles")).toBe("light");
    expect(wallpaperTone("night")).toBe("dark");
    expect(wallpaperTone("photo")).toBe("dark");
    expect(wallpaperTone("sky", 40)).toBe("dark");
  });
});
