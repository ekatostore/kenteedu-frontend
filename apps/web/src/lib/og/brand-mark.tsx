import { siteConfig } from "@/config/site";

import { ogColors } from "./theme";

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
        ...(fontFamily ? { fontFamily } : {}),
        lineHeight: 1,
      }}
    >
      {siteConfig.name.charAt(0).toUpperCase()}
    </div>
  );
}
