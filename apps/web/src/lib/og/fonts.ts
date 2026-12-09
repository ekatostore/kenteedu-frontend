import { readFile } from "node:fs/promises";
import { join } from "node:path";

type OgFont = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700 | 800;
  style: "normal";
};

const files = [
  { file: "Raleway-Bold.ttf", name: "Raleway", weight: 700 },
  { file: "Inter-Regular.ttf", name: "Inter", weight: 400 },
  { file: "Inter-ExtraBold.ttf", name: "Inter", weight: 800 },
] as const;

let cache: Promise<OgFont[]> | undefined;

export function loadOgFonts(): Promise<OgFont[]> {
  if (cache) return cache;
  cache = Promise.all(
    files.map(async ({ file, name, weight }): Promise<OgFont | null> => {
      try {
        const buffer = await readFile(join(process.cwd(), "src/assets/fonts", file));
        const data = buffer.buffer.slice(
          buffer.byteOffset,
          buffer.byteOffset + buffer.byteLength,
        ) as ArrayBuffer;
        return { name, data, weight, style: "normal" };
      } catch {
        return null;
      }
    }),
  ).then((fonts) => fonts.filter((font): font is OgFont => font !== null));
  return cache;
}

export function headingFamily(fonts: readonly OgFont[]): string {
  return fonts.some((font) => font.name === "Raleway") ? '"Raleway"' : '"Inter", sans-serif';
}
