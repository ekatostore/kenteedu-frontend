import type { CSSProperties } from "react";

export const PHOTO = "photo";
export const DEFAULT_WALLPAPER = "doodles";
export const DIM_MAX = 60;

export type WallpaperKind = "pattern" | "colour" | "photo";

export interface Wallpaper {
  key: string;
  label: string;
  kind: WallpaperKind;
  colour: string;
  image?: string;
  size?: string;
}

const svg = (width: number, height: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${body}</svg>`,
  )}")`;

const DOODLES = svg(
  160,
  160,
  `<g fill='none' stroke='#7a6a48' stroke-opacity='.2' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>` +
    `<path d='M18 30c8-5 16-5 22 0v22c-6-5-14-5-22 0z M40 30c6-5 14-5 22 0v22c-8-5-16-5-22 0z'/>` +
    `<path d='M104 54l26-26 8 8-26 26-11 3z M126 32l8 8 M104 54l4 4'/>` +
    `<path d='M34.0 95.0L36.7 102.3L44.5 102.6L38.4 107.4L40.5 114.9L34.0 110.6L27.5 114.9L29.6 107.4L23.5 102.6L31.3 102.3z'/>` +
    `<path d='M104 112l38-16-12 34-8-12z M122 118l20-22'/>` +
    `<circle cx='80' cy='78' r='11'/><ellipse cx='80' cy='78' rx='5' ry='11'/><path d='M69 78h22'/>` +
    `<path d='M58 142l28-10 3 8-28 10z M65 139l-1-3 M71 137l-1-3 M77 135l-1-3 M83 133l-1-3'/>` +
    `<path d='M18 150v-16l12-3v16'/><circle cx='15' cy='150' r='3'/><circle cx='27' cy='147' r='3'/>` +
    `<path d='M138 152l6-16 6 16 M140 147h8'/>` +
    `<path d='M80 18v8 M76 22h8 M146 70v8 M142 74h8 M62 104v6 M59 107h6'/>` +
    `</g>` +
    `<g fill='#7a6a48' fill-opacity='.2'><circle cx='12' cy='72' r='1.6'/><circle cx='100' cy='150' r='1.6'/><circle cx='150' cy='12' r='1.6'/><circle cx='58' cy='60' r='1.4'/></g>`,
);

const KENTE = svg(
  48,
  48,
  `<rect y='0' width='48' height='7' fill='#d9a520' fill-opacity='.18'/>` +
    `<rect y='24' width='48' height='3' fill='#d9a520' fill-opacity='.14'/>` +
    `<rect x='30' width='7' height='48' fill='#1e5e3a' fill-opacity='.1'/>` +
    `<rect x='10' width='3' height='48' fill='#1e5e3a' fill-opacity='.08'/>` +
    `<rect x='30' y='0' width='7' height='7' fill='#a8322d' fill-opacity='.18'/>` +
    `<rect x='10' y='24' width='3' height='3' fill='#a8322d' fill-opacity='.16'/>`,
);

const WAVES = svg(
  120,
  32,
  `<path d='M0 16 Q15 6 30 16 T60 16 T90 16 T120 16' fill='none' stroke='#4f8a96' stroke-opacity='.22' stroke-width='1.5'/>`,
);

export const WALLPAPERS: Wallpaper[] = [
  {
    key: "doodles",
    label: "School doodles",
    kind: "pattern",
    colour: "#efe7d6",
    image: DOODLES,
    size: "160px 160px",
  },
  {
    key: "kente",
    label: "Kente",
    kind: "pattern",
    colour: "#f5ecd8",
    image: KENTE,
    size: "48px 48px",
  },
  {
    key: "waves",
    label: "Waves",
    kind: "pattern",
    colour: "#e2eef0",
    image: WAVES,
    size: "120px 32px",
  },
  {
    key: "dots",
    label: "Dots",
    kind: "pattern",
    colour: "#edf0e5",
    image: "radial-gradient(rgba(84, 98, 64, 0.22) 1.3px, transparent 1.7px)",
    size: "18px 18px",
  },
  { key: "sand", label: "Sand", kind: "colour", colour: "#efe4cc" },
  { key: "mint", label: "Mint", kind: "colour", colour: "#d9eee2" },
  { key: "sky", label: "Sky", kind: "colour", colour: "#d9e8f5" },
  { key: "lilac", label: "Lilac", kind: "colour", colour: "#e7def3" },
  { key: "blush", label: "Blush", kind: "colour", colour: "#f5dfdc" },
  { key: "sage", label: "Sage", kind: "colour", colour: "#d9e2cd" },
  { key: "slate", label: "Slate", kind: "colour", colour: "#36423f" },
  { key: "night", label: "Night", kind: "colour", colour: "#1c2332" },
  { key: "plain", label: "Plain", kind: "colour", colour: "#fbf6ea" },
];

const BY_KEY = new Map(WALLPAPERS.map((w) => [w.key, w]));

export function findWallpaper(key: string): Wallpaper | undefined {
  return BY_KEY.get(key);
}

export function effectiveWallpaper(
  conversation: string,
  mine: string,
  school: string,
  hasPhoto: boolean,
): string {
  for (const key of [conversation, mine]) {
    if (key === PHOTO ? hasPhoto : BY_KEY.has(key)) return key;
  }
  return BY_KEY.has(school) ? school : DEFAULT_WALLPAPER;
}

export function wallpaperStyle(
  key: string,
  { dim = 0, photo }: { dim?: number; photo?: string | null } = {},
): CSSProperties {
  const shade = Math.min(Math.max(dim, 0), DIM_MAX) / 100;
  const layers: string[] = [];
  const sizes: string[] = [];
  const repeats: string[] = [];
  if (shade > 0) {
    layers.push(`linear-gradient(rgba(0, 0, 0, ${shade}), rgba(0, 0, 0, ${shade}))`);
    sizes.push("auto");
    repeats.push("no-repeat");
  }
  if (key === PHOTO && photo) {
    layers.push(`url("${photo}")`);
    sizes.push("cover");
    repeats.push("no-repeat");
    return {
      backgroundColor: "#2b2b2b",
      backgroundImage: layers.join(", "),
      backgroundSize: sizes.join(", "),
      backgroundRepeat: repeats.join(", "),
      backgroundPosition: "center",
    };
  }
  const found = findWallpaper(key) ?? findWallpaper(DEFAULT_WALLPAPER)!;
  if (found.image) {
    layers.push(found.image);
    sizes.push(found.size ?? "auto");
    repeats.push("repeat");
  }
  return {
    backgroundColor: found.colour,
    ...(layers.length
      ? {
          backgroundImage: layers.join(", "),
          backgroundSize: sizes.join(", "),
          backgroundRepeat: repeats.join(", "),
        }
      : {}),
  };
}

const DARK = new Set(["slate", "night"]);

export function wallpaperTone(key: string, dim = 0): "light" | "dark" {
  return key === PHOTO || dim >= 35 || DARK.has(key) ? "dark" : "light";
}
