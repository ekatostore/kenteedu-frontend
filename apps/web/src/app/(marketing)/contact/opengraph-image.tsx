import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "We’re happy to help.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "Contact us",
    title: "We’re happy to help.",
    subtitle: "Call, WhatsApp or email our team. We reply within one working day.",
  });
}
