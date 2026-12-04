import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Your school’s records are safe with us.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "Security & data",
    title: "Your school’s records are safe with us.",
    subtitle: "A separate database for every school, daily backups and a full audit trail.",
  });
}
