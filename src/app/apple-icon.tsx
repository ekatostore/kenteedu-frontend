import { renderIcon } from "@/lib/og/image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iPhone and iPad home-screen icon. */
export default function AppleIcon() {
  return renderIcon(180, "full");
}
