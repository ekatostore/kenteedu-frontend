import { renderIcon } from "@/lib/og/image";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Browser tab icon. */
export default function Icon() {
  return renderIcon(32);
}
