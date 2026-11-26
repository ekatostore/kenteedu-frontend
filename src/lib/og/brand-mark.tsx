import { siteConfig } from "@/config/site";

import { ogColors } from "./theme";

/**
 * The placeholder logo tile (gold square, first letter) for generated images.
 * TODO(brand): swap for the real logo once the name is chosen.
 */
export function BrandMark({
  size,
  radius,
  fontFamily,
}: {
  size: number;
  radius: number;
  fontFamily?: string;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: ogColors.accent,
        color: ogColors.inkDeep,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.round(size * 0.56),
        fontWeight: 800,
        // The image renderer reads every style it is given: never pass `undefined`.
        ...(fontFamily ? { fontFamily } : {}),
        lineHeight: 1,
      }}
    >
      {siteConfig.name.charAt(0).toUpperCase()}
    </div>
  );
}
