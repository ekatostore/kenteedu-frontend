import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Bring your school on board.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "Request to join",
    title: "Bring your school on board.",
    subtitle:
      "Tell us about your school in about three minutes. We call you within one working day.",
  });
}
