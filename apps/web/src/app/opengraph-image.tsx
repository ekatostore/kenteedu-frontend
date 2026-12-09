import { siteConfig } from "@/config/site";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    title: "Run your whole school from one place.",
    subtitle:
      "Admissions, attendance, results, fees and parent SMS for basic, JHS and SHS schools in Ghana.",
  });
}
