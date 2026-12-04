import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

import { BrandMark } from "./brand-mark";
import { headingFamily, loadOgFonts } from "./fonts";
import { kenteRepeat, ogColors } from "./theme";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

type LoadedFonts = Awaited<ReturnType<typeof loadOgFonts>>;

/** Only pass fonts when some were found; an empty list would remove the built-in fallback. */
function fontOptions(fonts: LoadedFonts) {
  return fonts.length > 0 ? { fonts } : {};
}

function KenteStripe({ height }: { height: number }) {
  // Enough repeats to cover 1200px; flex children because the renderer has no repeating gradients.
  const repeats = Math.ceil(OG_SIZE.width / kenteRepeat.reduce((sum, [, width]) => sum + width, 0));
  return (
    <div style={{ display: "flex", width: "100%", height, overflow: "hidden" }}>
      {Array.from({ length: repeats }).flatMap((_, index) =>
        kenteRepeat.map(([color, width], part) => (
          <div
            key={`${index}-${part}`}
            style={{ width, height, background: color, flexShrink: 0 }}
          />
        )),
      )}
    </div>
  );
}

export interface OgImageContent {
  /** Small gold label above the title, e.g. "Pricing". */
  eyebrow?: string;
  title: string;
  subtitle?: string;
}

/** The shared 1200×630 share card: brand green, Kente stripes, logo, title and address. */
export async function renderOgImage({ eyebrow, title, subtitle }: OgImageContent) {
  const fonts = await loadOgFonts();
  const host = new URL(siteConfig.url).host;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: ogColors.brand,
        color: "#ffffff",
        fontFamily: '"Inter", sans-serif',
      }}
    >
      <KenteStripe height={18} />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px 52px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <BrandMark size={64} radius={14} />
          <div
            style={{
              display: "flex",
              fontSize: 40,
              fontWeight: 700,
              fontFamily: headingFamily(fonts),
            }}
          >
            {siteConfig.name}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 980 }}>
          {eyebrow && (
            <div
              style={{
                display: "flex",
                color: ogColors.accent,
                fontSize: 26,
                fontWeight: 800,
                letterSpacing: 3,
                textTransform: "uppercase",
              }}
            >
              {eyebrow}
            </div>
          )}
          <div
            style={{
              display: "flex",
              fontSize: title.length > 48 ? 60 : 72,
              fontWeight: 700,
              lineHeight: 1.08,
              fontFamily: headingFamily(fonts),
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div
              style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: ogColors.onDark }}
            >
              {subtitle}
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 26, color: ogColors.onDark }}>{host}</div>
          <div
            style={{
              display: "flex",
              padding: "14px 28px",
              borderRadius: 14,
              background: ogColors.accent,
              color: ogColors.accentForeground,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            Request to join
          </div>
        </div>
      </div>
      <KenteStripe height={32} />
    </div>,
    { ...OG_SIZE, ...fontOptions(fonts) },
  );
}

export type IconVariant =
  /** Rounded gold tile on a transparent background — favicons and the web app manifest. */
  | "rounded"
  /** Edge-to-edge gold square — Apple touch icon (iOS adds its own rounded corners). */
  | "full"
  /** Letter kept inside the central safe zone — Android may crop it to a circle. */
  | "maskable";

/** Square icon built from the brand tile. */
export async function renderIcon(size: number, variant: IconVariant = "rounded") {
  const fonts = await loadOgFonts();
  const tile = variant === "maskable" ? Math.round(size * 0.62) : size;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: variant === "rounded" ? "transparent" : ogColors.accent,
        fontFamily: '"Inter", sans-serif',
      }}
    >
      <BrandMark size={tile} radius={variant === "rounded" ? Math.round(size * 0.22) : 0} />
    </div>,
    { width: size, height: size, ...fontOptions(fonts) },
  );
}
