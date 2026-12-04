import { ImageResponse } from "next/og";

import { schoolBrand } from "@/lib/school-brand";

/** The installed app's icons (P1): the school's first letter on its colour. "maskable" keeps
 * the letter inside the middle 80%, which phones may crop to a circle or squircle. */

const SIZES: Record<string, { px: number; maskable: boolean }> = {
  "96": { px: 96, maskable: false },
  "180": { px: 180, maskable: true }, // apple-touch-icon: iOS rounds the corners itself
  "192": { px: 192, maskable: false },
  "512": { px: 512, maskable: false },
  maskable: { px: 512, maskable: true },
};

export async function GET(_request: Request, context: { params: Promise<{ size: string }> }) {
  const { size } = await context.params;
  const spec = SIZES[size];
  if (!spec) return new Response("Not found", { status: 404 });
  const school = await schoolBrand();
  const background = school?.primary ?? "#123b2a";
  const letter = (school?.initial ?? "K").slice(0, 1).toUpperCase();
  const { px, maskable } = spec;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background,
        borderRadius: maskable ? 0 : px * 0.22,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: px * (maskable ? 0.56 : 0.7),
          height: px * (maskable ? 0.56 : 0.7),
          borderRadius: px,
          background: "#e3a72f",
          color: "#1e1d19",
          fontSize: px * (maskable ? 0.34 : 0.42),
          fontWeight: 700,
        }}
      >
        {letter}
      </div>
    </div>,
    {
      width: px,
      height: px,
      headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
    },
  );
}
